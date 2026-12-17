// Cockpit Projet · 09-vues.js : Demandes de changement, Go / No-Go, rapport de portefeuille, fiche en lecture, tuiles, vues risques et COPIL.
// Les fichiers js/ se chargent dans l'ordre (voir index.html) et partagent leurs déclarations.
"use strict";

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Demandes de changement
  // ═══════════════════════════════════════════════════════════════
  const STATUTS_CHG = {
    analyse:   { nom: "À analyser", emoji: "🔍", cls: "soft" },
    arbitrage: { nom: "À arbitrer", emoji: "⚖️", cls: "warn" },
    acceptee:  { nom: "Acceptée", emoji: "✅", cls: "ok" },
    refusee:   { nom: "Refusée", emoji: "⛔", cls: "danger" },
    reportee:  { nom: "Reportée", emoji: "↪️", cls: "soft" },
  };
  const PRIO_CHG = { haute: "🔴 Haute", moyenne: "🟠 Moyenne", basse: "⚪ Basse" };
  const changementsDe = p => (p.changements = p.changements || []);
  const chgOuverts = p => changementsDe(p).filter(c => c.statut === "analyse" || c.statut === "arbitrage");
  const numChg = (p, c) => "DC" + (changementsDe(p).indexOf(c) + 1);
  const nbr = v => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isNaN(n) ? 0 : n; };
  const signe = n => (n > 0 ? "+" : "") + new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(n);
  const uniteBudget = p => UNITES[p.budget?.unite] || "k€";
  function puceImpacts(p, c) {
    const I = c.impacts || {}; const L = [];
    if (nbr(I.delai)) L.push(`<span class="pill ${nbr(I.delai) > 0 ? "warn" : "ok"}">⏱️ ${signe(nbr(I.delai))} j</span>`);
    if (nbr(I.cout)) L.push(`<span class="pill ${nbr(I.cout) > 0 ? "warn" : "ok"}">💶 ${signe(nbr(I.cout))} ${uniteBudget(p)}</span>`);
    if (nbr(I.charge)) L.push(`<span class="pill soft">👥 ${signe(nbr(I.charge))} j/h</span>`);
    if (I.perimetre) L.push(`<span class="pill soft" title="${esc(I.perimetre)}">📐 ${esc(tronque(I.perimetre, 38))}</span>`);
    return L.join("");
  }
  Object.assign(ui, { chgFiltre: "ouvertes" });

  function vueChangements(p) {
    const C = changementsDe(p);
    const acc = C.filter(c => c.statut === "acceptee");
    const cumul = k => acc.reduce((n, c) => n + nbr(c.impacts?.[k]), 0);
    const f = ui.chgFiltre;
    const L = C.filter(c => f === "toutes" || (f === "ouvertes" ? ["analyse", "arbitrage"].includes(c.statut) : c.statut === f))
      .sort((a, b) => (["arbitrage", "analyse", "reportee", "acceptee", "refusee"].indexOf(a.statut) - ["arbitrage", "analyse", "reportee", "acceptee", "refusee"].indexOf(b.statut)) || (b.date || "").localeCompare(a.date || ""));
    const pl = p.planning; const nums = pl ? numerosCopil(pl) : new Map();
    const chip = (id, lib, n) => `<button class="chip ${f === id ? "on" : ""}" data-act="chg-filtre" data-id="${id}">${lib}${n != null ? ` <span class="muted">${n}</span>` : ""}</button>`;
    const carte = c => {
      const S_ = STATUTS_CHG[c.statut]; const reu = pl?.reunions.find(r => r.id === c.instance);
      const jal = (c.jalons || []).map(id => pl?.jalons.find(j => j.id === id)).filter(Boolean);
      return `<div class="chg-card ${c.statut}" data-act="chg-edit" data-id="${c.id}">
        <div class="row" style="gap:8px;flex-wrap:nowrap"><span class="code-pill">${numChg(p, c)}</span><b style="flex:1;min-width:0">${esc(c.titre) || "<i>Sans titre</i>"}</b><span class="pill ${S_.cls}">${S_.emoji} ${S_.nom}</span></div>
        <div class="muted" style="font-size:.82rem">${c.demandeur ? `👤 ${esc(c.demandeur)} · ` : ""}demandée le ${fmtDate(c.date)}${c.priorite ? ` · ${PRIO_CHG[c.priorite]}` : ""}${reu ? ` · 🏛️ ${esc(titreReu(reu, nums))}` : ""}</div>
        ${c.description ? `<div class="chg-desc">${esc(tronque(c.description, 180))}</div>` : ""}
        <div class="row" style="gap:6px">${puceImpacts(p, c) || `<span class="muted" style="font-size:.82rem">Impacts à évaluer</span>`}${jal.map(j => `<span class="pill soft">◆ ${esc(j.nom)}</span>`).join("")}</div>
        ${c.arbitrage ? `<div class="muted" style="font-size:.82rem">⚖️ Arbitrée le ${fmtDate(c.arbitrage.date)}${c.arbitrage.decideur ? ` par ${esc(c.arbitrage.decideur)}` : ""}${c.arbitrage.commentaire ? ` · ${esc(tronque(c.arbitrage.commentaire, 90))}` : ""}</div>` : ""}
        ${["analyse", "arbitrage"].includes(c.statut) ? `<div class="row"><span class="spacer"></span><button class="btn small" data-act="chg-arbitrer" data-id="${c.id}">⚖️ Arbitrer</button></div>` : ""}
      </div>`;
    };
    return `
      <div class="toolbar cp-tools"><h2 style="margin:0">🔄 Demandes de changement</h2><span class="muted">toute évolution du périmètre, des délais ou du budget, analysée puis arbitrée</span><span class="spacer"></span>
        <button class="btn ghost small" data-act="chg-csv">📊 Export CSV</button><button class="btn" data-act="chg-nouveau">＋ Demande</button></div>
      <div class="hf-tiles" style="margin-bottom:14px">
        <div><span>🔍 À analyser</span><b>${C.filter(c => c.statut === "analyse").length}</b><small>impacts à évaluer</small></div>
        <div class="${C.some(c => c.statut === "arbitrage") ? "warn" : ""}"><span>⚖️ À arbitrer</span><b>${C.filter(c => c.statut === "arbitrage").length}</b><small>à présenter en copil</small></div>
        <div><span>✅ Acceptées</span><b>${acc.length}</b><small>${[cumul("delai") ? `${signe(cumul("delai"))} j` : "", cumul("cout") ? `${signe(cumul("cout"))} ${uniteBudget(p)}` : ""].filter(Boolean).join(" · ") || "aucun impact cumulé"}</small></div>
        <div><span>⛔ Refusées / ↪️ reportées</span><b>${C.filter(c => c.statut === "refusee").length} / ${C.filter(c => c.statut === "reportee").length}</b><small>&nbsp;</small></div>
      </div>
      <div class="chips cp-tools" style="margin-bottom:12px">${chip("ouvertes", "En cours", chgOuverts(p).length)}${Object.entries(STATUTS_CHG).map(([k, x]) => chip(k, `${x.emoji} ${x.nom}`, C.filter(c => c.statut === k).length)).join("")}${chip("toutes", "Toutes", C.length)}</div>
      ${L.length ? `<div class="chg-grid">${L.map(carte).join("")}</div>`
        : `<div class="empty"><span class="big">🔄</span>${C.length ? "Aucune demande pour ce filtre." : "Aucune demande de changement. Dès qu'on vous demande d'ajouter, retirer ou décaler quelque chose, enregistrez-le ici : impacts évalués, puis arbitrage en copil."}<br><button class="btn" style="margin-top:12px" data-act="chg-nouveau">＋ Nouvelle demande</button></div>`}
      <p class="aide-i muted" style="font-size:.82rem;margin-top:12px">L'arbitrage crée la décision dans le journal, et peut décaler les jalons impactés et ajouter le surcoût au budget.</p>`;
  }

  function ouvrirChangement(id) {
    const p = proj(); const pl = p.planning; const nums = pl ? numerosCopil(pl) : new Map();
    const nouveau = !id;
    const c = id ? changementsDe(p).find(x => x.id === id) : { id: uid(), titre: "", demandeur: "", date: today(), priorite: "moyenne", description: "", justification: "", impacts: { delai: "", cout: "", charge: "", perimetre: "" }, jalons: [], instance: "", statut: "analyse", creeLe: today() };
    c.impacts = c.impacts || {};
    const copils = pl ? pl.reunions.filter(r => !r.annulee && r.type === "copil").sort((a, b) => a.date.localeCompare(b.date)) : [];
    const jalons = pl?.jalons.filter(j => j.date) || [];
    openModal(`
      <div class="modal-head" style="--c:#d9822b"><div class="row"><h2 style="margin:0">🔄 ${nouveau ? "Nouvelle demande de changement" : `${numChg(p, c)} · Demande de changement`}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        ${exemple("changement")}
        <div class="field"><label>Demande *</label><input type="text" id="chTitre" value="${esc(c.titre)}" placeholder="Ex : ajouter l'export des bulletins en PDF"></div>
        <div class="three">
          <div class="field"><label>Demandeur</label><input type="text" id="chQui" list="dlPersonnes" value="${esc(c.demandeur)}"></div>
          <div class="field"><label>Date de la demande</label><input type="date" id="chDate" value="${esc(c.date)}"></div>
          <div class="field"><label>Priorité</label><select id="chPrio">${Object.entries(PRIO_CHG).map(([k, v]) => `<option value="${k}" ${c.priorite === k ? "selected" : ""}>${v}</option>`).join("")}</select></div>
        </div>
        <div class="field"><label>Description</label><textarea id="chDesc" data-capt="${c.id}" placeholder="Qu'est-ce qui est demandé ?">${esc(c.description)}</textarea>${zoneCaptures(c)}</div>
        <div class="field"><label>Justification / bénéfice attendu</label><textarea id="chJust" rows="2" placeholder="Pourquoi ? Que se passe-t-il si on ne le fait pas ?">${esc(c.justification || "")}</textarea></div>
        <div class="field"><label>Impacts estimés</label>
          <div class="three">
            <label class="field" style="margin:0"><span class="lbl">⏱️ Délai (jours, + ou −)</span><input type="number" step="1" id="chDelai" value="${esc(c.impacts.delai)}" placeholder="0"></label>
            <label class="field" style="margin:0"><span class="lbl">💶 Coût (${uniteBudget(p)}, + ou −)</span><input type="number" step="0.1" id="chCout" value="${esc(c.impacts.cout)}" placeholder="0"></label>
            <label class="field" style="margin:0"><span class="lbl">👥 Charge (jours-homme)</span><input type="number" step="0.5" id="chCharge" value="${esc(c.impacts.charge)}" placeholder="0"></label>
          </div>
          <input type="text" id="chPer" value="${esc(c.impacts.perimetre)}" placeholder="📐 Impact sur le périmètre (ce qui s'ajoute, ce qui sort…)" style="margin-top:8px"></div>
        ${jalons.length ? `<div class="field"><label>Jalons impactés</label><div class="risk-pick">${jalons.map(j => `<label><input type="checkbox" data-chj="${j.id}" ${(c.jalons || []).includes(j.id) ? "checked" : ""}><span>◆ ${esc(j.nom)} · ${fmtDate(j.date)}</span></label>`).join("")}</div></div>` : ""}
        <div class="two-col" style="gap:14px">
          <div class="field"><label>Statut</label><select id="chStatut">${Object.entries(STATUTS_CHG).map(([k, x]) => `<option value="${k}" ${c.statut === k ? "selected" : ""} ${["acceptee", "refusee", "reportee"].includes(k) && !c.arbitrage ? "disabled" : ""}>${x.emoji} ${x.nom}</option>`).join("")}</select><div class="aide">Pour accepter, refuser ou reporter : bouton « Arbitrer ».</div></div>
          <div class="field"><label>Instance d'arbitrage</label><select id="chInst"><option value="">— À définir</option>${copils.map(r => `<option value="${r.id}" ${r.id === c.instance ? "selected" : ""}>🏛️ ${esc(titreReu(r, nums))} · ${fmtJM(r.date)}</option>`).join("")}</select></div>
        </div>
      </div>
      <div class="modal-foot">${!nouveau ? `<button class="btn danger" id="chDel">🗑️ Supprimer</button>` : "<span></span>"}<div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button>${["analyse", "arbitrage"].includes(c.statut) ? `<button class="btn ghost" id="chArb">⚖️ Arbitrer</button>` : ""}<button class="btn" id="chOk">Enregistrer</button></div></div>`);
    const lire = () => {
      const titre = $("#chTitre").value.trim(); if (!titre) { $("#chTitre").focus(); toast("✋ Décris la demande"); return false; }
      Object.assign(c, { titre, demandeur: $("#chQui").value.trim(), date: $("#chDate").value || today(), priorite: $("#chPrio").value, description: $("#chDesc").value, justification: $("#chJust").value,
        impacts: { delai: $("#chDelai").value, cout: $("#chCout").value, charge: $("#chCharge").value, perimetre: $("#chPer").value.trim() },
        jalons: $$("#modal [data-chj]").filter(x => x.checked).map(x => x.dataset.chj), instance: $("#chInst").value, statut: $("#chStatut").value });
      if (nouveau && !changementsDe(p).includes(c)) changementsDe(p).push(c);
      save(); return true;
    };
    $("#chOk").onclick = () => { if (lire()) { closeModal(); toast(nouveau ? "🔄 Demande de changement enregistrée" : "✅ Demande mise à jour"); } };
    $("#chArb")?.addEventListener("click", () => { if (lire()) ouvrirArbitrage(c.id); });
    $("#chDel")?.addEventListener("click", () => { if (!confirm(`Supprimer la demande ${numChg(p, c)} « ${c.titre} » ? La décision éventuellement créée reste dans le journal.`)) return; p.changements = changementsDe(p).filter(x => x !== c); save(); closeModal(); toast("🗑️ Demande supprimée"); });
    if (nouveau) setTimeout(() => $("#chTitre")?.focus(), 30);
  }

  function ouvrirArbitrage(id) {
    const p = proj(); const c = changementsDe(p).find(x => x.id === id); if (!c) return;
    const pl = p.planning; const delai = nbr(c.impacts?.delai); const cout = nbr(c.impacts?.cout);
    const jal = (c.jalons || []).map(j => pl?.jalons.find(x => x.id === j)).filter(Boolean);
    let verdict = "acceptee";
    const sponsor = nomRole(p, "Sponsor");
    const draw = () => openModal(`
      <div class="modal-head" style="--c:#7b5ea7"><div class="row"><h2 style="margin:0">⚖️ Arbitrer ${numChg(p, c)}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="panel" style="padding:12px 14px"><b>${esc(c.titre)}</b><div class="row" style="gap:6px;margin-top:6px">${puceImpacts(p, c)}</div></div>
        <div class="seg4">${["acceptee", "refusee", "reportee"].map(k => `<button class="${verdict === k ? "on" : ""}" data-v="${k}">${STATUTS_CHG[k].emoji} ${STATUTS_CHG[k].nom}</button>`).join("")}</div>
        <div class="two-col" style="gap:14px">
          <div class="field"><label>Date de l'arbitrage</label><input type="date" id="arDate" value="${(() => { const d = pl?.reunions.find(r => r.id === c.instance)?.date; return d && d <= today() ? d : today(); })()}"></div>
          <div class="field"><label>Décideur</label><input type="text" id="arQui" list="dlPersonnes" value="${esc(sponsor.split(",")[0] || "")}"></div>
        </div>
        <div class="field"><label>Commentaire / conditions</label><textarea id="arCom" rows="2" placeholder="Ex : accepté à condition de ne pas décaler la mise en production"></textarea></div>
        ${verdict === "acceptee" && delai && jal.length ? `<label class="type-row"><input type="checkbox" id="arJal" checked><span>Décaler ${jal.length > 1 ? `les ${jal.length} jalons impactés` : `le jalon « ${esc(jal[0].nom)} »`} de <b>${signe(delai)} jours</b> (${jal.map(j => `${esc(j.nom)} : ${fmtJM(j.date)} → ${fmtJM(addJ(j.date, delai))}`).join(" · ")})</span></label>` : ""}
        ${verdict === "acceptee" && cout && opt(p, "budget") ? `<label class="type-row"><input type="checkbox" id="arBud" checked><span>Ajouter <b>${signe(cout)} ${uniteBudget(p)}</b> au budget prévu (nouveau poste « ${numChg(p, c)} »)</span></label>` : ""}
        <div class="aide">La décision est ajoutée au journal des décisions${c.instance ? ", rattachée au copil choisi" : ""}.</div>
      </div>
      <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="arOk">Enregistrer l'arbitrage</button></div></div>`);
    const lier = () => {
      $$("#modal [data-v]").forEach(b => b.onclick = () => { verdict = b.dataset.v; const v = { d: $("#arDate").value, q: $("#arQui").value, c: $("#arCom").value }; draw(); lier(); $("#arDate").value = v.d; $("#arQui").value = v.q; $("#arCom").value = v.c; });
      $("#arOk").onclick = () => {
        const date = $("#arDate").value || today(); const decideur = $("#arQui").value.trim(); const com = $("#arCom").value.trim();
        c.statut = verdict; c.arbitrage = { date, decideur, commentaire: com };
        const statutDec = { acceptee: "validee", refusee: "refusee", reportee: "reportee" }[verdict];
        const imp = [delai && "Planning", cout && "Budget", c.impacts?.perimetre && "Périmètre"].filter(Boolean);
        const d = { id: uid(), titre: `Demande de changement ${numChg(p, c)} : ${c.titre}`, date, statut: statutDec, instance: c.instance || "", decideur, description: [c.description, com && `Arbitrage : ${com}`].filter(Boolean).join("\n\n"), impacts: imp, risques: [], creeLe: today(), changementId: c.id };
        if (c.decisionId) p.decisions = p.decisions.filter(x => x.id !== c.decisionId);
        p.decisions.push(d); c.decisionId = d.id;
        let msg = `⚖️ ${numChg(p, c)} ${STATUTS_CHG[verdict].nom.toLowerCase()}`;
        if ($("#arJal")?.checked) { jal.forEach(j => { j.date = addJ(j.date, delai); if (j.ancre) j.verrou = true; }); msg += ` · ${jal.length} jalon(s) décalé(s)`; }
        if ($("#arBud")?.checked) { budgetDe(p).lignes.push({ id: uid(), categorie: "autre", poste: `${numChg(p, c)} · ${c.titre}`, prevu: String(cout), engage: "", consomme: "", raf: "" }); msg += " · budget mis à jour"; }
        save(); closeModal(); toast(msg);
      };
    };
    draw(); lier();
  }

  function exporterCSVChg(p) {
    const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`; const nums = p.planning ? numerosCopil(p.planning) : new Map();
    const rows = changementsDe(p).map(c => { const r = p.planning?.reunions.find(x => x.id === c.instance); return [numChg(p, c), c.date, c.titre, c.demandeur, PRIO_CHG[c.priorite]?.replace(/^\S+\s/, "") || "", STATUTS_CHG[c.statut].nom, nbr(c.impacts?.delai) || "", nbr(c.impacts?.cout) || "", nbr(c.impacts?.charge) || "", c.impacts?.perimetre || "", r ? `${titreReu(r, nums)} ${r.date}` : "", c.arbitrage?.date || "", c.arbitrage?.decideur || "", c.arbitrage?.commentaire || "", c.description]; });
    telecharger(`changements-${nomFichier(p)}.csv`, "﻿" + [["N°", "Date", "Demande", "Demandeur", "Priorité", "Statut", "Délai (j)", `Coût (${uniteBudget(p)})`, "Charge (j/h)", "Périmètre", "Instance", "Arbitrée le", "Décideur", "Commentaire", "Description"].map(q).join(";"), ...rows.map(r => r.map(q).join(";"))].join("\n"), "text/csv;charset=utf-8");
  }

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Go / No-Go de mise en production
  // ═══════════════════════════════════════════════════════════════
  // 4e élément : « p » = gardé pour un petit projet ; « make » / « buy » = selon l'approche ; « nobuy » = pas pour du buy pur
  const CRITERES_GNG = [
    ["Recette", "La recette fonctionnelle est validée par le métier", true, "p"],
    ["Recette", "Aucune anomalie bloquante n'est ouverte", true, "p"],
    ["Recette", "Le PV de recette est signé", false, "p"],
    ["Technique", "Les tests de performance et de charge sont concluants", false, "nobuy"],
    ["Technique", "La sécurité et les droits d'accès sont validés", false],
    ["Technique", "Le plan de retour arrière est prêt et testé", true, "p"],
    ["Technique", "Les sauvegardes et la restauration sont vérifiées", false],
    ["Technique", "La documentation d'exploitation est livrée", false, "make"],
    ["Contrat & éditeur", "Le contrat de service (SLA) et le support de l'éditeur sont signés", false, "buy"],
    ["Contrat & éditeur", "La reprise des données est validée par le métier", true, "buy p"],
    ["Contrat & éditeur", "Le plan de réversibilité est rédigé", false, "buy"],
    ["Exploitation & support", "Le support est formé et connaît la procédure d'escalade", true, "p"],
    ["Exploitation & support", "Les procédures d'exploitation et la supervision sont en place", false],
    ["Utilisateurs", "Les utilisateurs clés sont formés", false, "p"],
    ["Utilisateurs", "La documentation utilisateur est disponible", false, "p"],
    ["Utilisateurs", "La communication de lancement est prête", false],
    ["Organisation", "La date et le créneau de bascule sont validés par le sponsor", true, "p"],
    ["Organisation", "L'équipe est mobilisée pour la bascule et l'hypercare (J à J+5)", false],
  ];
  const VERDICTS_GNG = {
    go:      { nom: "Go", emoji: "✅", cls: "ok", texte: "Mise en production autorisée" },
    reserve: { nom: "Go sous réserves", emoji: "⚠️", cls: "warn", texte: "Mise en production autorisée, avec des réserves à lever" },
    nogo:    { nom: "No-Go", emoji: "⛔", cls: "danger", texte: "Mise en production reportée" },
  };
  function gonogoDe(p) {
    if (!p.gonogo) p.gonogo = { jalonId: "", criteres: criteresGNG(p).map(critGNG), anomalies: { bloquantes: "", majeures: "", mineures: "", majLe: "" }, verdict: null };
    return p.gonogo;
  }
  const RX_MEP = /production|\bmep\b|mise en service|bascule|d[ée]ploiement|go.?live|livraison/i;
  function jalonMEP(p) {
    const J = p.planning?.jalons?.filter(j => j.date) || []; const g = p.gonogo;
    return (g?.jalonId && J.find(j => j.id === g.jalonId)) || J.filter(j => RX_MEP.test(j.nom)).sort((a, b) => a.date.localeCompare(b.date)).find(j => !j.atteint) || J.filter(j => RX_MEP.test(j.nom)).pop() || null;
  }
  function evalGoNoGo(p) {
    const g = gonogoDe(p); anosVersGNG(p); const C = g.criteres.filter(c => c.statut !== "na");
    const ok = C.filter(c => c.statut === "ok"), ko = C.filter(c => c.statut === "ko"), vides = C.filter(c => !c.statut);
    const koBloq = ko.filter(c => c.bloquant), videsBloq = vides.filter(c => c.bloquant);
    const anoB = nbr(g.anomalies.bloquantes), anoM = nbr(g.anomalies.majeures);
    const critiques = p.risques.filter(r => !CLOS.has(r.statut) && crit(r) >= 9);
    let reco;
    if (koBloq.length || anoB > 0) reco = { k: "nogo", lib: "⛔ No-Go recommandé", why: [koBloq.length && `${koBloq.length} critère(s) bloquant(s) non rempli(s)`, anoB > 0 && `${anoB} anomalie(s) bloquante(s) ouverte(s)`].filter(Boolean).join(" · ") };
    else if (videsBloq.length) reco = { k: "attente", lib: "⏳ Évaluation à compléter", why: `${videsBloq.length} critère(s) bloquant(s) non évalué(s)` };
    else if (ko.length || anoM > 0 || critiques.length) reco = { k: "reserve", lib: "⚠️ Go sous réserves", why: [ko.length && `${ko.length} critère(s) non bloquant(s) non rempli(s)`, anoM > 0 && `${anoM} anomalie(s) majeure(s)`, critiques.length && `${critiques.length} risque(s) critique(s) ouvert(s)`].filter(Boolean).join(" · ") };
    else if (vides.length) reco = { k: "reserve", lib: "⚠️ Go possible, évaluation incomplète", why: `${vides.length} critère(s) non évalué(s)` };
    else reco = { k: "go", lib: "✅ Go recommandé", why: "Tous les critères sont remplis" };
    return { g, C, ok, ko, vides, koBloq, anoB, anoM, critiques, reco, pct: C.length ? ok.length / C.length : 0 };
  }
  // indices tirés des autres briques
  function indiceGNG(p, c) {
    const g = p.gonogo;
    if (/anomalie bloquante/i.test(c.libelle) && g.anomalies.bloquantes !== "") return nbr(g.anomalies.bloquantes) ? `🐞 ${nbr(g.anomalies.bloquantes)} anomalie(s) bloquante(s) au compteur` : "🐞 Compteur : 0 anomalie bloquante";
    if (/documentation utilisateur/i.test(c.libelle)) { const D = (p.livrables || []).filter(d => ["manuel", "tuto"].includes(d.cat)); if (D.length) return `📚 ${D.map(d => `${esc(d.titre)} : ${STATUTS_DOC[d.statut]?.[0] || ""}`).join(" · ")}`; }
    if (/PV de recette/i.test(c.libelle)) { const D = (p.livrables || []).filter(d => /recette|pv/i.test(d.titre)); if (D.length) return `📚 ${D.map(d => `${esc(d.titre)} : ${STATUTS_DOC[d.statut]?.[0] || ""}`).join(" · ")}`; }
    return "";
  }

  // Objectifs mesurables (fiche d'identité) : cible, valeur actuelle et atteinte, suivis dans le Go / No-Go
  const ETATS_OBJ = { ok: ["✅", "Atteint"], encours: ["🟡", "En bonne voie"], ko: ["❌", "Non atteint"] };
  function objectifsSuivis(p) {
    const g = gonogoDe(p); g.objectifs = g.objectifs || {};
    return lignes(p.objectifs).map(texte => ({ texte, ...(g.objectifs[texte] || (g.objectifs[texte] = { cible: "", actuel: "", statut: "", majLe: "" })) , cle: texte }));
  }
  function blocObjectifsGNG(p) {
    const O = objectifsSuivis(p); const nOk = O.filter(o => o.statut === "ok").length;
    if (!O.length) return `<h3 style="margin:16px 0 6px">🎯 Objectifs du projet</h3><p class="muted" style="font-size:.88rem">Aucun objectif mesurable dans la fiche d'identité. <span class="link cp-tools" data-act="module" data-id="identite">Les ajouter →</span></p>`;
    return `<h3 style="margin:16px 0 6px">🎯 Objectifs du projet <span class="pill ${nOk === O.length ? "ok" : "soft"}">${nOk} / ${O.length} atteint(s)</span></h3>
      <div class="obj-liste">${O.map(o => `<div class="obj-ligne ${o.statut || "vide"}">
        <div class="obj-txt"><b>${esc(o.texte)}</b>${o.majLe ? `<small class="muted">mis à jour le ${fmtJM(o.majLe)}</small>` : ""}</div>
        <label>Cible<input class="inp" data-gno="${esc(o.cle)}" data-k="cible" value="${esc(o.cible)}" placeholder="ex. 100 %"></label>
        <label>Mesure actuelle<input class="inp" data-gno="${esc(o.cle)}" data-k="actuel" value="${esc(o.actuel)}" placeholder="ex. 70 %"></label>
        <div class="seg3 gng-seg">${Object.entries(ETATS_OBJ).map(([v, [ic, lib]]) => `<button class="${o.statut === v ? "on " + v : ""}" data-act="gn-obj" data-id="${esc(o.cle)}" data-v="${v}" title="${lib}">${ic}</button>`).join("")}</div>
      </div>`).join("")}</div>
      <p class="aide-i muted cp-tools" style="font-size:.8rem;margin:4px 0 0">Les objectifs viennent de la fiche d'identité. À mettre à jour avant la décision, puis au bilan de clôture.</p>`;
  }
  function vueGoNoGo(p, pl) {
    const E = evalGoNoGo(p); const g = E.g; const j = jalonMEP(p); const t = today();
    const cats = [...new Set(g.criteres.map(c => c.cat))];
    const seg = c => `<div class="seg3 gng-seg">${[["ok", "✅", "Rempli"], ["ko", "❌", "Non rempli"], ["na", "➖", "Sans objet"]].map(([v, ic, lib]) => `<button class="${c.statut === v ? "on " + v : ""}" data-act="gn-statut" data-id="${c.id}" data-v="${v}" title="${lib}">${ic}</button>`).join("")}</div>`;
    const V = g.verdict ? VERDICTS_GNG[g.verdict.v] : null;
    return `
      <div class="toolbar cp-tools"><h2 style="margin:0">🚦 Go / No-Go de mise en production</h2>
        <select class="inp" id="gnJalon" style="width:auto" title="Jalon de mise en production">${(pl.jalons || []).filter(x => x.date).map(x => `<option value="${x.id}" ${j?.id === x.id ? "selected" : ""}>◆ ${esc(x.nom)} · ${fmtDate(x.date)}</option>`).join("") || `<option>Aucun jalon</option>`}</select>
        <span class="spacer"></span><button class="btn small" data-act="capture">⛶ Mode capture</button></div>
      <div class="copil">
        <div class="cp-head"><div class="project-emoji" style="width:44px;height:44px;font-size:1.5rem" data-mono="${esc(monoProjet(p))}">${esc(p.emoji)}</div><div><div class="cp-proj">${esc(p.nom)} — Go / No-Go</div><div class="muted">${j ? `Mise en production : <b>${esc(j.nom)}</b> le ${fmtDate(j.date)}${j.date >= t ? ` (J-${diffJ(t, j.date)})` : ""}` : "Aucun jalon de mise en production : choisissez-en un ci-dessus"} · situation au ${fmtDate(t)}</div></div></div>
        <div class="gng-top">
          <div class="gng-reco ${V ? V.cls : E.reco.k}">
            ${V ? `<span class="muted">Décision du ${fmtDate(g.verdict.date)}${g.verdict.decideur ? ` · ${esc(g.verdict.decideur)}` : ""}</span><b>${V.emoji} ${V.nom}</b><span>${esc(g.verdict.commentaire || V.texte)}</span>
              <button class="btn ghost small cp-tools" data-act="gn-refaire" style="margin-top:6px">↺ Rouvrir l'évaluation</button>`
            : `<span class="muted">Recommandation</span><b>${E.reco.lib}</b><span>${E.reco.why}</span>
              <div class="row cp-tools" style="margin-top:8px">${Object.entries(VERDICTS_GNG).map(([k, x]) => `<button class="btn small ${k === "nogo" ? "danger" : k === "go" ? "green" : "ghost"}" data-act="gn-decider" data-id="${k}">${x.emoji} ${x.nom}</button>`).join("")}</div>`}
          </div>
          <div class="gng-score"><span class="muted">Critères remplis</span><b>${E.ok.length} / ${E.C.length}</b><div class="progress"><div style="width:${E.pct * 100}%"></div></div>
            <small>${E.koBloq.length ? `<span class="txt-danger">${E.koBloq.length} bloquant(s) KO</span> · ` : ""}${E.vides.length} à évaluer</small></div>
          <div class="gng-ano"><span class="muted">🐞 Anomalies de recette ouvertes</span>
            <div class="gng-ano-grid">${[["bloquantes", "Bloquantes", "danger"], ["majeures", "Majeures", "warn"], ["mineures", "Mineures", "soft"]].map(([k, lib, cls]) => `<label class="${cls}"><input type="number" min="0" class="inp" data-gna="${k}" value="${esc(g.anomalies[k])}" placeholder="0" ${anosAuto(p) ? "disabled" : ""}><span>${lib}</span></label>`).join("")}</div>
            <small class="muted">${anosAuto(p) ? `calculé depuis <span class="link" data-act="qa-vue" data-id="anomalies" data-module="qualite">Tests & anomalies</span>` : g.anomalies.majLe ? `mis à jour le ${fmtDate(g.anomalies.majLe)}` : "à reporter depuis votre outil de recette"}</small></div>
        </div>
        ${E.critiques.length ? `<div class="hl-banner" style="--k:#c9605a;margin:10px 0"><span>⚠️ ${E.critiques.length} risque(s) critique(s) encore ouvert(s) : ${E.critiques.map(r => esc(r.titre)).join(", ")}</span></div>` : ""}
        ${blocObjectifsGNG(p)}
        ${cats.map(cat => { const LC = g.criteres.filter(c => c.cat === cat); const okC = LC.filter(c => c.statut && c.statut !== "ko").length; return `<div class="gng-cat" data-pli="gng-${esc(cat)}" ${okC < LC.length ? "data-pli-ouvert" : ""}><h3 style="margin:16px 0 6px">${esc(cat)} <span class="pill ${okC === LC.length ? "ok" : "soft"}">${okC} / ${LC.length}</span></h3><div class="gng-liste">${LC.map(c => `
          <div class="gng-crit ${c.statut || "vide"}">
            ${seg(c)}
            <div style="flex:1;min-width:0"><b>${esc(c.libelle)}</b>${c.bloquant ? ` <span class="pill danger" title="Si ce critère n'est pas rempli, le No-Go est recommandé">bloquant</span>` : ""}
              ${indiceGNG(p, c) ? `<div class="muted" style="font-size:.8rem">${indiceGNG(p, c)}</div>` : ""}
              <input class="inp gng-com" data-gnc="${c.id}" value="${esc(c.commentaire)}" placeholder="Commentaire, preuve, réserve…"></div>
            <button class="x-btn cp-tools" data-act="gn-suppr" data-id="${c.id}" title="Retirer ce critère">✕</button>
          </div>`).join("")}</div></div>`; }).join("")}
        <div class="row cp-tools" style="margin-top:14px;flex-wrap:nowrap"><select class="inp" id="gnCat" style="width:auto">${[...new Set([...cats, "Autre"])].map(x => `<option>${esc(x)}</option>`).join("")}</select><input class="inp" id="gnNouv" placeholder="Ajouter un critère…"><label class="row" style="gap:4px;white-space:nowrap;font-size:.86rem"><input type="checkbox" id="gnBloq"> bloquant</label><button class="btn small" data-act="gn-ajout">＋</button></div>
      </div>
      <p class="aide-i muted cp-tools" style="font-size:.82rem;margin-top:10px">Évaluez chaque critère (✅ rempli, ❌ non rempli, ➖ sans objet). Un critère <b>bloquant</b> non rempli, ou une anomalie bloquante, entraîne une recommandation de No-Go. La décision finale est ajoutée au journal des décisions.</p>`;
  }

  function ouvrirVerdictGNG(v) {
    const p = proj(); const g = gonogoDe(p); const E = evalGoNoGo(p); const j = jalonMEP(p); const pl = p.planning; const nums = numerosCopil(pl);
    const reus = pl.reunions.filter(r => !r.annulee && ["copil", "libre", "cloture"].includes(r.type)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
    const V = VERDICTS_GNG[v];
    const reserves = [...E.ko.map(c => c.libelle), E.anoM ? `${E.anoM} anomalie(s) majeure(s) à corriger` : ""].filter(Boolean);
    openModal(`
      <div class="modal-head" style="--c:${v === "nogo" ? "#b4413c" : v === "go" ? "#2e7d5b" : "#d9822b"}"><div class="row"><h2 style="margin:0">${V.emoji} Décision : ${V.nom}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <p style="margin:0">${V.texte}${j ? ` pour <b>${esc(j.nom)}</b> (${fmtDate(j.date)})` : ""}. Recommandation de l'outil : <b>${E.reco.lib}</b>.</p>
        <div class="three">
          <div class="field"><label>Date</label><input type="date" id="gvDate" value="${today()}"></div>
          <div class="field"><label>Décideur</label><input type="text" id="gvQui" list="dlPersonnes" value="${esc(nomRole(p, "Sponsor").split(",")[0] || "")}"></div>
          <div class="field"><label>Instance</label><select id="gvInst"><option value="">Hors instance</option>${reus.map(r => `<option value="${r.id}">${(TYPES_REU[r.type] || TYPES_REU.libre).emoji} ${esc(titreReu(r, nums))} · ${fmtJM(r.date)}</option>`).join("")}</select></div>
        </div>
        <div class="field"><label>${v === "nogo" ? "Motif et conditions pour une nouvelle date" : v === "reserve" ? "Réserves à lever" : "Commentaire"}</label><textarea id="gvCom" rows="3">${v === "reserve" ? esc(reserves.join("\n")) : v === "nogo" ? esc([...E.koBloq.map(c => c.libelle), E.anoB ? `${E.anoB} anomalie(s) bloquante(s)` : ""].filter(Boolean).join("\n")) : ""}</textarea></div>
        ${v === "reserve" && reserves.length ? `<label class="type-row"><input type="checkbox" id="gvAct" checked><span>Créer une action par réserve dans le registre des actions</span></label>` : ""}
        ${v === "go" && j && !j.atteint && j.date <= today() ? `<label class="type-row"><input type="checkbox" id="gvJal" checked><span>Marquer le jalon « ${esc(j.nom)} » comme atteint</span></label>` : ""}
      </div>
      <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="gvOk">Enregistrer la décision</button></div></div>`);
    $("#gvOk").onclick = () => {
      const date = $("#gvDate").value || today(); const decideur = $("#gvQui").value.trim(); const com = $("#gvCom").value.trim(); const inst = $("#gvInst").value;
      const d = { id: uid(), titre: `${V.emoji} ${V.nom} de mise en production${j ? ` : ${j.nom}` : ""}`, date, statut: "validee", instance: inst, decideur, description: com, impacts: v === "nogo" ? ["Planning"] : [], risques: [], creeLe: today() };
      if (g.verdict?.decisionId) p.decisions = p.decisions.filter(x => x.id !== g.verdict.decisionId);
      p.decisions.push(d);
      g.verdict = { v, date, decideur, commentaire: com, instance: inst, decisionId: d.id, reco: E.reco.k };
      if ($("#gvAct")?.checked) lignes(com).forEach(l => ajouterAction(p, { texte: `Lever la réserve : ${l}`, echeance: j?.date || "", source: "decision:" + d.id }));
      if ($("#gvJal")?.checked && j) j.atteint = true;
      save(); closeModal(); render(); toast(`${V.emoji} Décision « ${V.nom} » enregistrée dans le journal`);
    };
  }

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    const { act, id } = el.dataset;
    if (!/^(chg|gn)-/.test(act)) return;
    const p = proj(); if (!p) return;
    switch (act) {
      case "chg-nouveau": ouvrirChangement(null); return;
      case "chg-edit": if (e.target.closest("[data-act=chg-arbitrer]")) return; ouvrirChangement(id); return;
      case "chg-arbitrer": e.stopPropagation(); ouvrirArbitrage(id); return;
      case "chg-filtre": ui.chgFiltre = id; render(); return;
      case "chg-csv": exporterCSVChg(p); return;
    }
    const g = gonogoDe(p);
    switch (act) {
      case "gn-obj": { const o = objectifsSuivis(p).find(x => x.cle === id); if (o) { const s = g.objectifs[o.cle]; s.statut = s.statut === el.dataset.v ? "" : el.dataset.v; s.majLe = today(); } break; }
      case "gn-statut": { const c = g.criteres.find(x => x.id === id); c.statut = c.statut === el.dataset.v ? "" : el.dataset.v; break; }
      case "gn-suppr": { const c = g.criteres.find(x => x.id === id); if (!confirm(`Retirer le critère « ${c.libelle} » ?`)) return; g.criteres = g.criteres.filter(x => x !== c); break; }
      case "gn-ajout": { const v = $("#gnNouv").value.trim(); if (!v) { $("#gnNouv").focus(); return; } g.criteres.push({ id: uid(), cat: $("#gnCat").value, libelle: v, bloquant: $("#gnBloq").checked, statut: "", commentaire: "" }); break; }
      case "gn-decider": ouvrirVerdictGNG(id); return;
      case "gn-refaire": if (!confirm("Rouvrir l'évaluation ? La décision déjà enregistrée reste dans le journal des décisions.")) return; g.verdict = null; break;
      default: return;
    }
    save(); render();
  });
  document.addEventListener("input", e => {
    const p = proj(); if (!p) return;
    if (e.target.dataset?.gnc) { const c = gonogoDe(p).criteres.find(x => x.id === e.target.dataset.gnc); if (c) { c.commentaire = e.target.value; save(); } }
    if (e.target.dataset?.gna) { const g = gonogoDe(p); g.anomalies[e.target.dataset.gna] = e.target.value; g.anomalies.majLe = today(); save(); }
    if (e.target.dataset?.gno) { objectifsSuivis(p); const s = gonogoDe(p).objectifs[e.target.dataset.gno]; if (s) { s[e.target.dataset.k] = e.target.value; s.majLe = today(); save(); } }
  });
  document.addEventListener("change", e => {
    if (e.target.dataset?.gna) render();
    if (e.target.id === "gnJalon") { gonogoDe(proj()).jalonId = e.target.value; save(); render(); }
  });

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Rapport de portefeuille (synthèse direction)
  // ═══════════════════════════════════════════════════════════════
  function meteoProjet(p) {
    const C = p.planning?.methode ? histoMeteo(p.planning).map(x => ({ d: x.r.date, m: x.m.global })).filter(x => x.m) : [];
    const F = Object.entries(p.flash || {}).filter(([, f]) => f?.meteo?.global).map(([d, f]) => ({ d, m: f.meteo.global }));
    return [...C, ...F].filter(x => x.d <= today()).sort((a, b) => a.d.localeCompare(b.d)).pop() || null;
  }
  document.addEventListener("click", e => {
    const el = e.target.closest?.("[data-module][data-act]"); if (!el) return;
    ui.ecran = "projet"; ui.module = el.dataset.module === "cr" ? "instances" : el.dataset.module; window.scrollTo(0, 0);
    if (el.dataset.module === "cr") ui.vueInst = "reunions";
  }, true);
  function flechesNav(nav) {
    if (!nav || !nav.children.length) return;
    if (!nav.querySelector(":scope > .nav-fleche")) {
      nav.insertAdjacentHTML("afterbegin", `<button class="nav-fleche g" data-sens="-1" aria-label="Onglets précédents" tabindex="-1">‹</button>`);
      nav.insertAdjacentHTML("beforeend", `<button class="nav-fleche d" data-sens="1" aria-label="Onglets suivants" tabindex="-1">›</button>`);
      const actif = nav.querySelector(".active");
      if (actif && (actif.offsetLeft < nav.scrollLeft || actif.offsetLeft + actif.offsetWidth > nav.scrollLeft + nav.clientWidth)) nav.scrollLeft = actif.offsetLeft - 40;
    }
    nav.classList.toggle("deborde-g", nav.scrollLeft > 2);
    nav.classList.toggle("deborde-d", nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 2);
  }
  ["#tabs", "#subtabs"].forEach(sel => {
    const nav = $(sel); if (!nav) return;
    new MutationObserver(() => flechesNav(nav)).observe(nav, { childList: true });
    nav.addEventListener("scroll", () => flechesNav(nav), { passive: true });
    nav.addEventListener("click", e => { const f = e.target.closest(".nav-fleche"); if (!f) return; e.stopPropagation(); nav.scrollBy({ left: +f.dataset.sens * nav.clientWidth * .6, behavior: "smooth" }); }, true);
  });
  window.addEventListener("resize", () => ["#tabs", "#subtabs"].forEach(sel => flechesNav($(sel))));

  // Vue d'ensemble : tuiles empilées sans trous (chaque tuile prend la hauteur de son contenu)
  function tassementTuiles() {
    const g = $(".dash-grid"); if (!g) return;
    $$(".dash-grid > .panel").forEach(t => { t.style.gridRowEnd = "auto"; });
    $$(".dash-grid > .panel").forEach(t => { t.style.gridRowEnd = `span ${Math.ceil(t.getBoundingClientRect().height) + 20}`; });
  }
  new MutationObserver(() => requestAnimationFrame(tassementTuiles)).observe($("#main"), { childList: true });
  window.addEventListener("resize", () => requestAnimationFrame(tassementTuiles));
  document.fonts?.ready.then(() => tassementTuiles());

  function vueRapportPortefeuille() {
    const t = today(); const fin3m = addJ(t, 92);
    const nbf = v => new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(v);
    const P = S.projets.map(p => {
      const st = statsRisques(p); const av = avancementTemps(p); const pl = p.planning?.methode ? p.planning : null;
      const prochain = pl ? pl.jalons.filter(j => j.date && !j.atteint && j.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0] : null;
      const glisses = pl ? pl.jalons.filter(j => !j.atteint && glissement(j) > 0) : [];
      const T = opt(p, "budget") && budgetDe(p).lignes.length ? totauxBudget(p) : null;
      const att = p.decisions.filter(d => d.statut === "attente").length + (pl ? copilsAStatuer(p).length : 0) + chgOuverts(p).length;
      const mep = jalonMEP(p);
      const gng = p.gonogo ? (p.gonogo.verdict ? VERDICTS_GNG[p.gonogo.verdict.v] : { nom: evalGoNoGo(p).reco.lib.replace(/^\S+\s/, ""), cls: { go: "ok", reserve: "warn", nogo: "danger", attente: "soft" }[evalGoNoGo(p).reco.k] }) : null;
      // points de vigilance : courts, du plus grave au moins grave
      const V = [];
      if (st.critiques.length) V.push([st.critiques.some(r => crit(r) >= 9) ? "rouge" : "orange", `${st.critiques.length} risque${st.critiques.length > 1 ? "s" : ""} élevé${st.critiques.length > 1 ? "s" : ""}`]);
      if (st.retard.length) V.push(["rouge", `${st.retard.length} action${st.retard.length > 1 ? "s" : ""} en retard`]);
      if (T && T.ecart > 0.005) V.push(["orange", `Budget +${fmtB(p, T.ecart)}`]);
      if (att) V.push(["bleu", `${att} arbitrage${att > 1 ? "s" : ""} attendu${att > 1 ? "s" : ""}`]);
      return { p, st, av, prochain, glisses, T, att, mep, gng, V, meteo: meteoProjet(p) };
    });
    const jalons = P.flatMap(x => x.p.planning?.methode ? x.p.planning.jalons.filter(j => j.date && !j.atteint && j.date >= t && j.date <= fin3m).map(j => ({ x, j })) : []).sort((a, b) => a.j.date.localeCompare(b.j.date)).slice(0, 6);
    const risques = P.flatMap(x => x.st.critiques.map(r => ({ x, r }))).sort((a, b) => crit(b.r) - crit(a.r)).slice(0, 5);
    const arbitrages = P.flatMap(x => [
      ...x.p.decisions.filter(d => d.statut === "attente").map(d => ({ x, txt: d.titre, sous: "Décision" })),
      ...chgOuverts(x.p).map(c => ({ x, txt: c.titre, sous: `Changement ${numChg(x.p, c)}${nbr(c.impacts?.delai) ? ` · ${signe(nbr(c.impacts.delai))} j` : ""}${nbr(c.impacts?.cout) ? ` · ${signe(nbr(c.impacts.cout))} ${uniteBudget(x.p)}` : ""}` })),
    ]).slice(0, 6);
    const budg = P.filter(x => x.T); const tot = k => budg.reduce((n, x) => n + (x.T[k] || 0), 0);
    const nomCourt = x => esc(x.p.code || tronque(x.p.nom, 18));
    const chiffre = (n, lib, alerte) => `<div><b class="${alerte && n ? "rp2-alerte" : ""}">${n}</b><span>${lib}</span></div>`;
    const ligne = x => { const m = x.meteo ? METEO[x.meteo.m] : null; return `
      <tr class="clic" data-act="ouvrir-projet" data-id="${x.p.id}">
        <td><b>${esc(x.p.nom)}</b><small>${[x.p.code, nomRole(x.p, "Sponsor") || nomRole(x.p, "Chef de projet")].filter(Boolean).map(esc).join(" · ")}</small></td>
        <td class="rp2-meteo" title="${m ? `${m[1]} · ${fmtDate(x.meteo.d)}` : "Météo non renseignée"}">${m ? m[0] : `<span class="muted">—</span>`}</td>
        <td>${pastilleSante(bilanSante(x.p))}</td>
        <td>${x.av ? `<div class="rp2-barre"><i style="width:${Math.round(x.av.pct * 100)}%"></i></div><small>${Math.round(x.av.pct * 100)} % du temps</small>` : `<span class="muted">—</span>`}</td>
        <td>${x.prochain ? `${esc(tronque(x.prochain.nom, 30))}<small>${fmtDate(x.prochain.date)}${glissement(x.prochain) > 0 ? ` <span class="rp2-rouge">· +${glissement(x.prochain)} j</span>` : ""}</small>` : `<span class="muted">—</span>`}</td>
        <td>${x.V.length ? `<ul class="rp2-pts">${x.V.map(([c, txt]) => `<li class="${c}">${txt}</li>`).join("")}</ul>` : `<span class="rp2-ok">Rien à signaler</span>`}</td>
        <td>${x.gng ? `<span class="rp2-mep ${x.gng.cls}">${esc(x.gng.nom)}</span>${x.mep ? `<small>${fmtDate(x.mep.date)}</small>` : ""}` : x.mep && !x.mep.atteint ? `${fmtDate(x.mep.date)}<small>${esc(tronque(x.mep.nom, 24))}</small>` : `<span class="muted">—</span>`}</td>
      </tr>`; };
    return `
      <div class="copil rp2">
        <div class="cp-head"><div><div class="cp-proj">Rapport de portefeuille</div><div class="muted">Situation au ${fmtDate(t)} · ${S.projets.length} projet${S.projets.length > 1 ? "s" : ""}</div></div><span class="spacer"></span><button class="btn small cp-tools" data-act="capture">⛶ Mode capture</button></div>
        <div class="rp2-chiffres">
          ${chiffre(P.filter(x => x.glisses.length).length, "en glissement", true)}
          ${chiffre(P.reduce((n, x) => n + x.st.critiques.length, 0), "risques élevés", true)}
          ${chiffre(P.reduce((n, x) => n + x.st.retard.length, 0), "actions en retard", true)}
          ${chiffre(P.reduce((n, x) => n + x.att, 0), "arbitrages attendus", false)}
          ${budg.length ? `<div><b class="${tot("ecart") > 0.005 ? "rp2-alerte" : ""}">${Math.round(tot("consomme") / (tot("prevu") || 1) * 100)} %</b><span>budget consommé${tot("ecart") > 0.005 ? ` · atterrissage +${nbf(tot("ecart"))}${new Set(budg.map(x => x.p.budget.unite)).size === 1 ? " " + uniteBudget(budg[0].p) : ""}` : ""}</span></div>` : ""}
        </div>
        <table class="rp2-table"><thead><tr><th>Projet</th><th>Météo</th><th>Santé</th><th>Avancement</th><th>Prochain jalon</th><th>Points de vigilance</th><th>Mise en production</th></tr></thead><tbody>${P.map(ligne).join("")}</tbody></table>
        <div class="rp2-bas">
          <section><h4>Prochains jalons</h4>${jalons.length ? jalons.map(({ x, j }) => `<div class="rp2-item"><span class="rp2-date">${fmtJM(j.date)}</span><span>${esc(j.nom)}${glissement(j) > 0 ? ` <span class="rp2-rouge">+${glissement(j)} j</span>` : ""}<small>${nomCourt(x)}</small></span></div>`).join("") : `<p class="muted">Aucun jalon dans les 3 prochains mois.</p>`}</section>
          <section><h4>Risques à surveiller</h4>${risques.length ? risques.map(({ x, r }) => `<div class="rp2-item"><span class="rp2-score ${niveau(crit(r))}">${crit(r)}</span><span>${esc(r.titre)}<small>${nomCourt(x)}${r.responsable ? ` · ${esc(r.responsable)}` : ""}</small></span></div>`).join("") : `<p class="muted">Aucun risque élevé ou critique.</p>`}</section>
          <section><h4>Arbitrages attendus</h4>${arbitrages.length ? arbitrages.map(a => `<div class="rp2-item"><span>${esc(a.txt)}<small>${nomCourt(a.x)} · ${esc(a.sous)}</small></span></div>`).join("") : `<p class="muted">Aucun arbitrage en attente.</p>`}</section>
        </div>
      </div>
      <p class="muted cp-tools" style="font-size:.82rem;margin-top:10px">Météo : dernière saisie (copil ou flash report). Cliquez sur une ligne pour ouvrir le projet.</p>`;
  }

  // ═══════════════ Fiche d'identité : mode lecture (présentation soignée, rien n'est modifiable)
  Object.assign(ui, { ficheMode: "lecture" });
  function basculeFiche() {
    return `<div class="seg2 fiche-mode" role="group" aria-label="Mode de la fiche"><button class="${ui.ficheMode !== "saisie" ? "on" : ""}" data-act="fiche-mode" data-id="lecture">👁️ Lecture</button><button class="${ui.ficheMode === "saisie" ? "on" : ""}" data-act="fiche-mode" data-id="saisie">✏️ Saisie</button></div>`;
  }
  function vueIdentiteLecture(p) {
    const av = avancementTemps(p); const t = today();
    const vide = (lib = "Non renseigné") => `<span class="idl-vide">${lib} · <span class="link" data-act="fiche-mode" data-id="saisie">compléter</span></span>`;
    const texte = v => v && String(v).trim() ? `<div class="idl-texte">${esc(v).replace(/\n/g, "<br>")}</div>` : vide();
    const liste = (v, cls = "") => { const L = lignes(v); return L.length ? `<ul class="idl-liste ${cls}">${L.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : vide(); };
    const duree = p.dateDebut && p.dateFin && p.dateFin >= p.dateDebut ? (() => { const j = diffJ(p.dateDebut, p.dateFin); return j >= 60 ? `${Math.round(j / 30.4)} mois` : `${Math.round(j / 7)} semaines`; })() : "";
    const pl = p.planning?.methode ? p.planning : null;
    const prochain = pl ? pl.jalons.filter(j => j.date && !j.atteint && j.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0] : null;
    const bl = backlogDe(p);
    const ordreRoles = r => { const i = ROLES.indexOf(r); return i < 0 ? 99 : i; };
    const inter = p.interlocuteurs.slice().sort((a, b) => ordreRoles(a.role) - ordreRoles(b.role));
    if (p.captures?.length) capObjets.set(p.id, p);
    return `
      <div class="toolbar cp-tools"><h2 style="margin:0">🪪 Fiche d'identité</h2>${basculeFiche()}<span class="spacer"></span><button class="btn small" data-act="capture">⛶ Mode capture</button></div>
      ${bandeauProfil(p)}
      <div class="idl">
        <section class="idl-tete" style="--c:${p.couleur}">
          <div class="project-emoji" style="width:64px;height:64px;font-size:2.1rem" data-mono="${esc(monoProjet(p))}">${esc(p.emoji)}</div>
          <div style="flex:1;min-width:0">
            <div class="row" style="gap:10px"><h2 class="idl-nom">${esc(p.nom)}</h2>${p.code ? `<span class="code-pill">${esc(p.code)}</span>` : ""}${badgesProfil(p)}</div>
            <div class="idl-meta">
              <span>📅 ${p.dateDebut ? `${fmtDate(p.dateDebut)} → ${p.dateFin ? `${fmtDate(p.dateFin)} <span class="muted">(${p.finFerme ? "date ferme" : "date estimée"}${duree ? ` · ${duree}` : ""})</span>` : "fin non fixée"}` : "Dates à préciser"}</span>
              ${opt(p, "budget") && fmtMontant(p.budget) ? `<span>💶 ${fmtMontant(p.budget)}</span>` : ""}
              ${pl ? `<span>${METHODES[pl.methode].emoji} ${METHODES[pl.methode].nom}</span>` : ""}
            </div>
          </div>
          ${av ? `<div class="idl-av"><b>${Math.round(av.pct * 100)} %</b><span>du temps écoulé</span><div class="progress time"><div style="width:${av.pct * 100}%"></div></div><small>${av.restants >= 0 ? `J-${av.restants}` : `dépassé de ${-av.restants} j`}</small></div>` : ""}
        </section>

        ${blocEtapesLecture(p)}
        <div class="idl-grille">
          <div class="idl-principal">
            <section class="panel"><h3>📝 Description</h3>${texte(p.description)}</section>
            <section class="panel idl-enjeu"><h3>🎯 Enjeu</h3>${p.enjeu && p.enjeu.trim() ? `<blockquote>${esc(p.enjeu).replace(/\n/g, "<br>")}</blockquote>` : vide()}</section>
            <section class="panel"><h3>🏁 Objectifs mesurables</h3>${liste(p.objectifs, "idl-obj")}</section>
            <section class="panel"><h3>📐 Périmètre</h3>
              <div class="idl-perim"><div><h4>Inclus</h4>${liste(p.perimetreIn, "idl-in")}</div><div><h4>Exclu</h4>${liste(p.perimetreOut, "idl-out")}</div></div></section>
          </div>
          <div class="idl-cote">
            <section class="panel"><h3>📅 Repères</h3>
              <div class="kv"><span class="muted">Début</span><b>${p.dateDebut ? fmtDate(p.dateDebut) : "—"}</b></div>
              <div class="kv"><span class="muted">Fin</span><b>${p.dateFin ? fmtDate(p.dateFin) : "—"}</b></div>
              ${etapesActives(p).length ? `<div class="kv"><span class="muted">Étape</span><b>${etapeCourante(p).emoji} ${esc(etapeCourante(p).nom)}${etapesDe(p).mode === "timeline" ? "" : ` <span class="muted" style="font-weight:400">(navigation libre)</span>`}</b></div>` : ""}
              ${prochain ? `<div class="kv"><span class="muted">Prochain jalon</span><b>${esc(prochain.nom)} · ${fmtJM(prochain.date)} ${badgeGlissement(prochain)}</b></div>` : ""}
              ${opt(p, "budget") ? `<div class="kv"><span class="muted">Budget</span><b>${fmtMontant(p.budget) || "—"}</b></div>` : ""}
              <div class="kv"><span class="muted">Modules</span><b>${[opt(p, "budget") && "💶 Budget", opt(p, "charge") && "📊 Charge"].filter(Boolean).join(" · ") || "aucun"}</b></div>
            </section>
            <section class="panel"><h3>🔗 Liens</h3>
              ${bl.url ? `<a class="idl-lien" href="${esc(bl.url)}" target="_blank" rel="noopener"><span>📋 Backlog${bl.outil ? ` · ${OUTILS_BL[bl.outil]}` : ""}</span><span>↗</span></a>` : ""}
              ${p.liens.filter(l => l.url).map(l => `<a class="idl-lien" href="${esc(l.url)}" target="_blank" rel="noopener"><span>${esc(l.libelle || l.url)}</span><span>↗</span></a>`).join("")}
              ${!bl.url && !p.liens.some(l => l.url) ? vide("Aucun lien") : ""}
            </section>
          </div>
        </div>

        ${blocToleranceFiche(p, true)}
        <section class="panel"><h3>👥 Interlocuteurs <span class="muted" style="font-weight:400;font-size:.85rem">· ${p.interlocuteurs.length} personne(s), ${p.interlocuteurs.filter(i => i.copil).length} au copil</span></h3>
          ${inter.length ? `<div class="idl-gens">${inter.map(i => { const x = personne(i.personneId) || { nom: "(personne supprimée)" }; return `
            <div class="idl-pers">
              <div class="idl-init">${esc((x.nom || "?").split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase())}</div>
              <div style="min-width:0"><b>${esc(x.nom)}</b><div class="idl-role">${esc(i.role)}${i.copil ? ` <span class="pill soft">copil</span>` : ""}</div>
                <div class="muted" style="font-size:.8rem">${[x.fonction, x.entite].filter(Boolean).map(esc).join(" · ")}</div>
                ${x.email ? `<a class="idl-mail" href="mailto:${esc(x.email)}">${esc(x.email)}</a>` : ""}</div>
            </div>`; }).join("")}</div>` : vide("Aucun interlocuteur")}
        </section>

        ${p.notes?.trim() || p.captures?.length ? `<section class="panel"><h3>🗒️ Notes</h3>${p.notes?.trim() ? `<div class="idl-texte">${esc(p.notes).replace(/\n/g, "<br>")}</div>` : ""}
          ${p.captures?.length ? `<div class="cap-zone" style="margin-top:10px">${p.captures.map(c => `<figure class="cap-vig"><img data-capimg="${esc(c.fichier)}" alt="${esc(c.nom || "Capture")}" title="Agrandir" data-act="cap-voir" data-id="${p.id}" data-c="${c.id}"></figure>`).join("")}</div>` : ""}</section>` : ""}
      </div>`;
  }
  document.addEventListener("click", e => {
    const el = e.target.closest?.("[data-act]"); if (!el) return;
    if (el.dataset.act === "fiche-mode") { ui.ficheMode = el.dataset.id; render(); window.scrollTo(0, 0); }
    if (el.dataset.act === "fiche-saisie") { allerA("projet", "identite"); ui.ficheMode = "saisie"; render(); }
  });

  // ═══════════════ Vue d'ensemble personnalisable : catalogue de tuiles
  // Choix et ordre enregistrés dans _commun.json (S.tuiles), communs à tous les projets.
  const TUILES = [
    { id: "sante", brique: "cockpit", emoji: "🩺", nom: "Santé du projet", desc: "Score sur 100 et les alertes les plus importantes du bilan de santé" },
    { id: "avancement", brique: "planif", emoji: "⏳", nom: "Avancement calendaire", desc: "Temps écoulé, sprint en cours, prochain jalon, backlog, Go / No-Go" },
    { id: "jalons", brique: "planif", emoji: "◆", nom: "Prochains jalons", desc: "Les 5 prochains jalons et leur glissement" },
    { id: "fiche", brique: "identite", emoji: "🪪", nom: "Le projet en bref", desc: "Enjeu et objectifs mesurables" },
    { id: "interlocuteurs", brique: "identite", emoji: "👥", nom: "Interlocuteurs clés", desc: "Sponsor, chef de projet, PO…" },
    { id: "backlog", brique: "backlog", emoji: "📈", nom: "Backlog", desc: "Avancement, vélocité, fin estimée, éléments bloqués" },
    { id: "risques", brique: "risques", emoji: "🎯", nom: "Risques (matrice)", desc: "Chiffres clés et mini-matrice" },
    { id: "toprisques", brique: "risques", emoji: "⚠️", nom: "Top risques", desc: "Les 5 risques les plus critiques" },
    { id: "copil", brique: "instances", emoji: "🏛️", nom: "Prochain copil", desc: "Date, préparation et tâches à faire" },
    { id: "meteo", brique: "instances", emoji: "🌤️", nom: "Météo du projet", desc: "Dernière météo et son évolution" },
    { id: "gonogo", brique: "planif", emoji: "🚦", nom: "Go / No-Go", desc: "Recommandation et critères avant la mise en production" },
    { id: "reunions", brique: "instances", emoji: "📝", nom: "Réunions & comptes rendus", desc: "Prochaines réunions et CR à rédiger" },
    { id: "decisions", brique: "decisions", emoji: "📒", nom: "Décisions & actions", desc: "Actions ouvertes, en retard, décisions à statuer" },
    { id: "retard", brique: "decisions", emoji: "⏰", nom: "Actions en retard", desc: "La liste, à cocher directement" },
    { id: "changements", brique: "decisions", emoji: "🔄", nom: "Demandes de changement", desc: "À analyser, à arbitrer, impacts" },
    { id: "livrables", brique: "livrables", emoji: "📚", nom: "Livrables & docs", desc: "Avancement, retards et prochaines échéances" },
    { id: "budget", brique: "budget", emoji: "💶", nom: "Budget", desc: "Consommé, atterrissage et écart" },
    { id: "retex", brique: "retex", emoji: "🎓", nom: "Retex", desc: "Derniers enseignements" },
    { id: "aujourdhui", brique: "cockpit", emoji: "📌", nom: "À faire aujourd'hui", desc: "Seulement ce qui arrive à échéance aujourd'hui ou qui est en retard" },
    { id: "echeances", brique: "cockpit", emoji: "📅", nom: "Prochaines échéances", desc: "Actions, réunions, jalons et revues à venir" },
    { id: "flash", brique: "cockpit", emoji: "📰", nom: "Flash report de la semaine", desc: "Météo de la semaine et envoi" },
    { id: "tendances", brique: "cockpit", emoji: "📈", nom: "Tendances", desc: "Évolution semaine après semaine des risques, retards et avancement" },
    { id: "etape", brique: "cockpit", emoji: "🧭", nom: "Étape du projet", desc: "Étape en cours, jour, critères pour la terminer, étape suivante" },
    { id: "problemes", brique: "risques", emoji: "💥", nom: "Problèmes", desc: "Risques avérés et problèmes ouverts, depuis combien de temps" },
    { id: "avreel", brique: "planif", emoji: "📊", nom: "Avancement réel", desc: "Réalisé comparé au prévu, phase par phase" },
    { id: "objectifs", brique: "identite", emoji: "🎯", nom: "Objectifs du projet", desc: "Cible, mesure actuelle et atteinte de chaque objectif" },
    { id: "temps", brique: "identite", emoji: "⏱️", nom: "Temps passé", desc: "Jours passés comparés au prévu (module Charge)" },
    { id: "preparation", brique: "instances", emoji: "✅", nom: "Réunions à préparer", desc: "Les réunions des 15 prochains jours : à préparer, en préparation, prêtes" },
    { id: "radar", brique: "risques", emoji: "🎯", nom: "Risques et problèmes", desc: "Chiffres clés, mini-matrice, top 3 et problèmes ouverts" },
    { id: "agenda", brique: "cockpit", emoji: "📅", nom: "Jalons et échéances", desc: "Les prochains jalons, réunions, actions et revues, en une liste" },
    { id: "meteoflash", brique: "cockpit", emoji: "🌤️", nom: "Météo et flash report", desc: "Dernière météo du copil et flash report de la semaine" },
    { id: "coach", brique: "cockpit", emoji: "🧭", nom: "Coach : prochaines choses à faire", desc: "Les prochaines étapes conseillées par le coach pour l'étape en cours, à cocher" },
    { id: "journal", brique: "cockpit", emoji: "📓", nom: "Journal de bord", desc: "La note du jour, à écrire directement depuis la vue d'ensemble" },
    { id: "mep", brique: "planif", emoji: "🚀", nom: "Mise en production", desc: "Compte à rebours, étapes faites, intervenants, étapes du jour" },
    { id: "qualite", brique: "qualite", emoji: "🧪", nom: "Tests & anomalies", desc: "Cas de test joués, anomalies ouvertes et bloquantes" },
    { id: "formation", brique: "formation", emoji: "🧑‍🏫", nom: "Formation", desc: "Présence, satisfaction et prochaines sessions" },
    { id: "mco", brique: "mco", emoji: "🔧", nom: "MCO", desc: "Liens vers les statistiques et le ticketing, backlog du prochain lot" },
  ];
  const TUILES_DEFAUT = ["sante", "coach", "radar", "meteoflash", "aujourdhui", "agenda", "budget"];
  Object.assign(ui, { ckPerso: false });
  const tuileValide = id => TUILES.some(t => t.id === id);
  function dispoTuiles() {
    // la tuile Santé est ajoutée une fois en tête des dispositions déjà personnalisées
    if (S.tuiles && !Array.isArray(S.tuiles) && !S.tuiles.sante) { S.tuiles.sante = true; if (!(S.tuiles.cols || []).flat().includes("sante")) (S.tuiles.cols[0] = S.tuiles.cols[0] || []).unshift("sante"); save(); }
    if (S.tuiles && !Array.isArray(S.tuiles) && !S.tuiles.epure) { const cols = [[], [], []]; TUILES_DEFAUT.forEach((id, i) => cols[i % 3].push(id)); S.tuiles = { n: 3, cols, sante: true, epure: true, coach: true }; save(); }
    // la tuile Coach est ajoutée une fois, sous « À faire aujourd'hui » (ou en tête), aux dispositions déjà personnalisées
    if (S.tuiles && !Array.isArray(S.tuiles) && !S.tuiles.coach) { S.tuiles.coach = true; const cols = S.tuiles.cols = S.tuiles.cols || [[]]; if (!cols.flat().includes("coach")) { const c = cols.find(x => (x || []).includes("aujourdhui")); if (c) c.splice(c.indexOf("aujourdhui") + 1, 0, "coach"); else (cols[0] = cols[0] || []).unshift("coach"); } save(); }
    let T = S.tuiles;
    if (!T || Array.isArray(T)) { const L = (Array.isArray(T) ? T : TUILES_DEFAUT).filter(tuileValide); const cols = [[], [], []]; L.forEach((id, i) => cols[i % 3].push(id)); T = { n: 3, cols }; }
    const n = Math.min(4, Math.max(1, +T.n || 3)); const cols = Array.from({ length: n }, (_, i) => (T.cols?.[i] || []).filter(tuileValide));
    (T.cols || []).slice(n).forEach(c => cols[n - 1].push(...(c || []).filter(tuileValide))); // colonnes en trop : reportées dans la dernière
    return { n, cols };
  }
  const tuilesChoisies = () => dispoTuiles().cols.flat();
  const enregistrerDispo = T => { S.tuiles = { n: T.n, cols: T.cols, sante: true, epure: true, coach: true }; save(); };
  const titreTuile = (emoji, nom, lien = "") => { const titre = !String(nom).includes("<") ? (window.I18N?.translateText(String(nom)) ?? nom) : nom; return `<div class="row" style="margin-bottom:8px"><h3 style="margin:0">${emoji} ${titre}</h3><span class="spacer"></span>${lien}</div>`; };
  const lienTuile = (txt, attrs) => `<span class="link" ${attrs}>${txt} →</span>`;

  function tuilesEnPlus(p) {
    const t = today(); const pl = p.planning?.methode ? p.planning : null; const nums = pl ? numerosCopil(pl) : new Map();
    const T = {};
    // ◆ Prochains jalons
    T.jalons = () => { const J = pl ? pl.jalons.filter(j => j.date && !j.atteint && j.date >= t).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5) : [];
      return titreTuile("◆", "Prochains jalons", lienTuile("Planning", `data-act="pl-vue" data-id="jalons" data-module="planif"`)) + (J.length ? J.map(j => `<div class="av-ligne"><span class="av-lib">${fmtDate(j.date)}</span><span class="av-val"><b>${esc(j.nom)}</b>${glissement(j) ? `<small><span class="${glissement(j) > 0 ? "txt-danger" : "txt-ok"}">${glissement(j) > 0 ? "+" : ""}${glissement(j)} j</span> par rapport à la date initiale</small>` : ""}</span></div>`).join("") : `<p class="muted">${pl ? "Aucun jalon à venir." : "Pas encore de planning."}</p>`); };
    // 🪪 Le projet en bref
    T.fiche = () => titreTuile("🪪", "Le projet en bref", lienTuile("Fiche", `data-act="module" data-id="identite"`))
      + (p.enjeu?.trim() ? `<div class="tu-enjeu">${esc(p.enjeu)}</div>` : `<p class="muted">Enjeu non renseigné.</p>`)
      + (lignes(p.objectifs).length ? `<ul class="idl-liste idl-obj" style="margin-top:10px">${lignes(p.objectifs).slice(0, 4).map(o => `<li>${esc(o)}</li>`).join("")}</ul>` : "");
    // 📈 Backlog
    T.backlog = () => { const A = analyseBacklog(p);
      if (!A) return titreTuile("📈", "Backlog") + `<p class="muted">Aucun import. <span class="link" data-act="module" data-id="backlog">Importer un export CSV</span></p>`;
      const mep = jalonMEP(p);
      return titreTuile("📈", "Backlog", lienTuile("Analyse", `data-act="module" data-id="backlog"`))
        + `<div class="mini-kpis"><div><b>${Math.round(A.pct * 100)} %</b><span>terminé</span></div><div><b>${A.velocite ? Math.round(A.velocite * 10) / 10 : "—"}</b><span>vélocité / sprint</span></div><div class="${A.bloques.length ? "danger" : ""}"><b>${A.bloques.length}</b><span>bloqué(s)</span></div></div>`
        + `<div class="progress"><div style="width:${A.pct * 100}%"></div></div>`
        + `<p class="muted" style="font-size:.84rem;margin:8px 0 0">${A.dateFinEstimee ? `Fin estimée le <b class="${mep && A.dateFinEstimee > mep.date ? "txt-danger" : ""}">${fmtDate(A.dateFinEstimee)}</b>${mep ? ` · mise en production le ${fmtDate(mep.date)}` : ""}` : "Fin estimée : vélocité insuffisante"} · photo du ${fmtDate(A.I.date)}</p>`; };
    // ⚠️ Top risques
    T.toprisques = () => { const R = p.risques.filter(r => !CLOS.has(r.statut)).sort((a, b) => crit(b) - crit(a)).slice(0, 5);
      return titreTuile("⚠️", "Top risques", lienTuile("Registre", `data-act="vue" data-id="registre" data-module="risques"`)) + (R.length ? R.map(r => `<div class="tu-ligne clic" data-act="open" data-id="${r.id}"><span class="crit ${niveau(crit(r))}">${crit(r)}</span><span style="flex:1;min-width:0"><b>${esc(r.titre)}</b><small>${STATUT[r.statut].nom}${r.responsable ? ` · ${esc(r.responsable)}` : ""}</small></span></div>`).join("") : `<p class="muted">Aucun risque ouvert.</p>`); };
    // 🏛️ Prochain copil
    T.copil = () => { const r = pl ? pl.reunions.filter(x => x.type === "copil" && !x.annulee && x.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0] : null;
      if (!r) return titreTuile("🏛️", "Prochain copil") + `<p class="muted">Aucun copil à venir.</p>`;
      const d = r.prep || {}; const taches = p.actions.filter(a => a.auto && a.source?.id === r.id);
      const ok = (b, lib) => `<li class="${b ? "fait" : ""}">${b ? "✓" : "○"} ${lib}</li>`;
      return titreTuile("🏛️", esc(titreReu(r, nums)), lienTuile("Préparer", `data-act="in-prep" data-id="${r.id}" data-module="instances"`))
        + `<div class="av-tete"><b>J-${diffJ(t, r.date)}</b><span>${fmtCourt(r.date)} à ${heureOk(r.heure).replace(":", "h")}</span></div>`
        + `<ul class="tu-check">${ok(d.meteo && Object.values(d.meteo).some(Boolean), "Météo renseignée")}${ok(lignes(d.faits).length, "Faits marquants")}${ok(lignes(d.decisions).length || p.decisions.some(x => x.statut === "attente"), "Décisions attendues")}${taches.length ? ok(taches.every(a => a.fait), `Tâches de préparation : ${taches.filter(a => a.fait).length} / ${taches.length}`) : ""}</ul>`; };
    // 🚦 Go / No-Go
    T.gonogo = () => { const j = jalonMEP(p);
      if (!j) return titreTuile("🚦", "Go / No-Go") + `<p class="muted">Aucun jalon de mise en production.</p>`;
      const E = evalGoNoGo(p); const V = p.gonogo.verdict ? VERDICTS_GNG[p.gonogo.verdict.v] : null;
      return titreTuile("🚦", "Go / No-Go", lienTuile("Évaluer", `data-act="pl-vue" data-id="gonogo" data-module="planif"`))
        + `<div class="gng-reco ${V ? V.cls : E.reco.k}" style="padding:10px 12px"><span class="muted">${V ? `Décision du ${fmtDate(p.gonogo.verdict.date)}` : "Recommandation"}</span><b style="font-size:1.05rem">${V ? `${V.emoji} ${V.nom}` : E.reco.lib}</b></div>`
        + `<p class="muted" style="font-size:.84rem;margin:8px 0 0">${esc(j.nom)} le ${fmtDate(j.date)} · ${E.ok.length}/${E.C.length} critères · ${E.anoB} bloquante(s), ${E.anoM} majeure(s)</p>`; };
    // 📝 Réunions & comptes rendus
    T.reunions = () => { if (!p.planning) return titreTuile("📝", "Réunions & comptes rendus") + `<p class="muted">Aucune réunion.</p>`;
      const R = p.planning.reunions.filter(r => !r.annulee && !TYPES_REU[r.type]?.agile);
      const avenir = R.filter(r => r.date >= t).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
      const aRediger = R.filter(r => r.date < t && r.date >= addJ(t, -60) && !r.cr?.diffuseLe);
      return titreTuile("📝", "Réunions & comptes rendus", lienTuile("Ouvrir", `data-act="module" data-id="cr"`))
        + (aRediger.length ? `<div class="kv clic" data-act="module" data-id="cr"><span class="txt-danger">✍️ ${aRediger.length} compte(s) rendu(s) à finaliser</span></div>` : "")
        + (avenir.length ? avenir.map(r => `<div class="av-ligne clic" data-act="cr-ouvrir" data-id="${r.id}" data-module="cr"><span class="av-lib">${fmtCourt(r.date)}</span><span class="av-val"><b>${(TYPES_REU[r.type] || TYPES_REU.libre).emoji} ${esc(titreReu(r, numerosCopil(p.planning)))}</b><small>${heureOk(r.heure).replace(":", "h")}${r.cr ? " · préparation commencée" : ""}</small></span></div>`).join("") : `<p class="muted">Aucune réunion à venir.</p>`); };
    // ⏰ Actions en retard
    T.retard = () => { const R = actionsToutes(p).filter(x => !x.a.fait && x.a.echeance && x.a.echeance < t).sort((a, b) => a.a.echeance.localeCompare(b.a.echeance));
      return titreTuile("⏰", `Actions en retard${R.length ? ` <span class="pill danger">${R.length}</span>` : ""}`, lienTuile("Registre", `data-act="dc-vue" data-id="actions" data-module="decisions"`))
        + (R.length ? R.slice(0, 6).map(x => `<div class="tu-ligne"><button class="check" data-act="dc-fait" data-id="${x.a.id}" aria-label="Marquer comme faite"></button><span class="clic" style="flex:1;min-width:0" data-act="dc-edit" data-id="${x.a.id}"><b>${esc(x.a.texte)}</b><small>${x.a.responsable ? esc(x.a.responsable) + " · " : ""}<span class="txt-danger">${diffJ(x.a.echeance, t)} j de retard</span></small></span></div>`).join("") + (R.length > 6 ? `<p class="muted" style="font-size:.8rem;margin:6px 0 0">… et ${R.length - 6} autre(s)</p>` : "") : `<p class="rp2-ok">Aucune action en retard 👍</p>`); };
    // 🔄 Demandes de changement
    T.changements = () => { const C = changementsDe(p); const O = chgOuverts(p);
      return titreTuile("🔄", "Demandes de changement", lienTuile("Ouvrir", `data-act="dc-vue" data-id="changements" data-module="decisions"`))
        + `<div class="mini-kpis"><div><b>${C.filter(c => c.statut === "analyse").length}</b><span>à analyser</span></div><div class="${C.some(c => c.statut === "arbitrage") ? "warn" : ""}"><b>${C.filter(c => c.statut === "arbitrage").length}</b><span>à arbitrer</span></div><div><b>${C.filter(c => c.statut === "acceptee").length}</b><span>acceptée(s)</span></div></div>`
        + (O.length ? O.slice(0, 3).map(c => `<div class="tu-ligne clic" data-act="chg-edit" data-id="${c.id}" data-module="decisions"><span class="code-pill">${numChg(p, c)}</span><span style="flex:1;min-width:0"><b>${esc(c.titre)}</b><small>${STATUTS_CHG[c.statut].nom}${nbr(c.impacts?.delai) ? ` · ${signe(nbr(c.impacts.delai))} j` : ""}${nbr(c.impacts?.cout) ? ` · ${signe(nbr(c.impacts.cout))} ${uniteBudget(p)}` : ""}</small></span></div>`).join("") : `<p class="muted" style="margin:0">Aucune demande en cours.</p>`); };
    // 📚 Livrables
    T.livrables = () => { const L = livrablesDe(p); const fini = L.filter(d => ["valide", "diffuse"].includes(d.statut));
      const ret = L.filter(d => d.echeance && d.echeance < t && !["valide", "diffuse"].includes(d.statut));
      const proch = L.filter(d => d.echeance && d.echeance >= t && !["valide", "diffuse"].includes(d.statut)).sort((a, b) => a.echeance.localeCompare(b.echeance)).slice(0, 3);
      return titreTuile("📚", "Livrables & docs", lienTuile("Ouvrir", `data-act="module" data-id="livrables"`))
        + `<div class="mini-kpis"><div><b>${L.length}</b><span>documents</span></div><div><b>${fini.length}</b><span>validés ou diffusés</span></div><div class="${ret.length ? "danger" : ""}"><b>${ret.length}</b><span>en retard</span></div></div>`
        + [...ret, ...proch].slice(0, 4).map(d => `<div class="av-ligne"><span class="av-lib ${d.echeance < t ? "txt-danger" : ""}">${fmtJM(d.echeance)}</span><span class="av-val"><b>${esc(d.titre)}</b><small>${STATUTS_DOC[d.statut]?.[0] || ""}${d.responsable ? ` · ${esc(d.responsable)}` : ""}</small></span></div>`).join(""); };
    // 💶 Budget
    T.budget = () => { const B = budgetDe(p); if (!B.lignes.length) return titreTuile("💶", "Budget") + `<p class="muted">Aucun poste budgétaire. <span class="link" data-act="module" data-id="budget">Saisir le budget</span></p>`;
      const X = totauxBudget(p);
      return titreTuile("💶", "Budget", lienTuile("Suivi", `data-act="module" data-id="budget"`))
        + `<div class="av-tete"><b>${Math.round(X.conso * 100)} %</b><span>consommé</span><span class="spacer"></span><span class="av-reste">${fmtB(p, X.consomme)} / ${fmtB(p, X.prevu)}</span></div>`
        + `<div class="progress"><div style="width:${Math.min(100, X.conso * 100)}%"></div></div>`
        + `<div class="av-ligne" style="margin-top:8px"><span class="av-lib">Atterrissage</span><span class="av-val"><b>${fmtB(p, X.atterrissage)}</b><small class="${X.ecart > 0.005 ? "txt-danger" : "txt-ok"}">${X.ecart > 0.005 ? `dépassement de ${fmtB(p, X.ecart)}` : X.ecart < -0.005 ? `économie de ${fmtB(p, -X.ecart)}` : "conforme au prévu"}</small></span></div>`; };
    // 🎓 Retex
    T.tendances = () => titreTuile("📈", "Tendances", lienTuile("Tout voir", `data-act="ck-vue" data-id="tendances"`))
      + `<div class="td-mini">${INDICATEURS.filter(i => ["reel", "critiques", "problemes", "retard"].includes(i.id)).map(i => carteTendance(p, i)).join("") || `<p class="muted">Les tendances se construisent semaine après semaine.</p>`}</div>`;
    // 🧭 Étape du projet
    T.etape = () => {
      const A = etapesActives(p);
      if (!A.length) return titreTuile("🧭", "Étape du projet") + `<p class="muted">Aucune étape choisie. <span class="link" data-act="module" data-id="identite">Les choisir dans la fiche d'identité →</span></p>`;
      const r = rangCourant(p, A); const e = etapeCourante(p); const d = datesEtape(p, e.id); const C = criteresEtape(p, e); const ok = C.filter(c => c.ok).length; const ret = r < A.length ? retardEtape(p, e) : 0;
      return titreTuile("🧭", "Étape du projet", `<span class="link" data-act="es-go" data-m="mine" data-s="etape" data-e="${e.id}">Détail →</span>`)
        + (r >= A.length ? `<p style="margin:0"><b>🏁 Projet clos</b> : toutes les étapes sont terminées.</p>` : `<div class="tu-etape"><span class="tu-etape-ic">${e.emoji}</span><div><b>${esc(e.nom)}</b><small>${window.I18N?.t("dashboard.phasePosition", { current: r + 1, total: A.length }) || `étape ${r + 1} sur ${A.length}`} · ${libDates(d)}${d.debut && d.fin && d.debut <= t && t <= d.fin ? ` · J${diffJ(d.debut, t) + 1}/${diffJ(d.debut, d.fin) + 1}` : ""}${ret ? ` · <span class="txt-danger">⏰ +${ret} j</span>` : ""}</small></div></div>`)
        + `<div class="pf-etapes" style="margin:8px 0">${A.map((x, k) => `<span class="${k < r ? "fini" : k === r ? "cours" : ""}" title="${esc(x.nom)}"></span>`).join("")}</div>`
        + (r < A.length && C.length ? `<div class="muted" style="font-size:.82rem;margin-bottom:4px">${window.I18N?.t("dashboard.toCompletePhase") || "Pour la terminer"} : ${ok} / ${C.length} ${window.I18N?.t("dashboard.criteria") || "critère(s)"}</div>${C.map(c => `<div class="tu-crit ${c.ok ? "ok" : ""}">${c.ok ? "✅" : "⬜"} ${esc(window.I18N?.translateText(c.lib) || c.lib)}</div>`).join("")}` : "")
        + (() => { const M = manquesPasses(p); if (!M.length) return ""; return `<div class="tu-rattraper"><div class="muted" style="font-size:.82rem;margin:8px 0 4px">⚠️ À rattraper des étapes précédentes : ${M.length}</div>${M.slice(0, 4).map(({ e: ep, x }) => { const g = critPage(x.lib); return `<div class="tu-crit ${g ? "clic" : ""}" ${g ? `data-act="es-go" data-p="${p.id}" data-m="${g[1]}" data-s="${g[2]}" data-crit="${esc(x.lib)}"` : ""}>⬜ ${esc(ep.court || ep.nom)} : ${esc(window.I18N?.translateText(x.lib) || x.lib)}</div>`; }).join("")}${M.length > 4 ? `<div class="muted" style="font-size:.8rem">… et ${M.length - 4} autre(s) · <span class="link" data-act="es-go" data-m="mine" data-s="etape" data-e="${e.id}">voir Ma mission</span></div>` : ""}</div>`; })()
        + (r < A.length ? (() => { const x = prochainPas(p, e); return x ? `<div class="tu-next clic" data-act="co-ouvrir" data-id="${e.id}"><span>👉</span><span style="flex:1;min-width:0"><small>${window.I18N?.t("dashboard.nextStep") || "Prochaine chose à faire"}</small><b>${esc(x.lib)}</b></span><span class="muted">›</span></div>` : ""; })() : "")
        + (A[r + 1] ? `<div class="muted" style="font-size:.8rem;margin-top:6px">Ensuite : ${A[r + 1].emoji} ${esc(A[r + 1].nom)}</div>` : "");
    };
    // 💥 Problèmes
    T.problemes = () => { const O = problemesOuverts(p).sort((x, y) => crit(y) - crit(x)); const res = p.risques.filter(r => estProbleme(r) && r.resoluLe).length;
      return titreTuile("💥", `Problèmes${O.length ? ` <span class="pill danger">${O.length}</span>` : ""}`, lienTuile("Ouvrir", `data-act="vue" data-id="problemes" data-module="risques"`))
        + `<div class="mini-kpis" style="grid-template-columns:1fr 1fr"><div class="${O.length ? "danger" : ""}"><b>${O.length}</b><span>ouvert(s)</span></div><div><b>${res}</b><span>résolu(s)</span></div></div>`
        + (O.length ? O.slice(0, 4).map(r => `<div class="tu-ligne clic" data-act="open" data-id="${r.id}"><span>💥</span><span style="flex:1;min-width:0"><b>${esc(r.titre || "Problème")}</b><small>${r.avereLe ? `ouvert depuis ${diffJ(r.avereLe, t)} j` : ""}${r.actions.length ? ` · ${r.actions.filter(x => x.fait).length}/${r.actions.length} action(s)` : " · aucune action"}${r.responsable ? ` · 👤 ${esc(r.responsable)}` : ""}</small></span></div>`).join("")
          : `<p class="muted" style="margin:6px 0 0">🌤️ Aucun problème ouvert.</p>`);
    };
    // 📊 Avancement réel
    T.avreel = () => { const pl = p.planning; const AR = avancementReel(p);
      if (!pl?.methode) return titreTuile("📊", "Avancement réel") + `<p class="muted">Mettez d'abord en place la planification.</p>`;
      if (!AR) return titreTuile("📊", "Avancement réel") + `<p class="muted">Option désactivée. <span class="link" data-act="pl-avreel">Activer l'avancement réel →</span></p>`;
      const barre = (lib, v, cls) => `<div class="tu-av"><span>${lib}</span><span class="tu-av-b"><i class="${cls}" style="width:${Math.round(v * 100)}%"></i></span><b>${Math.round(v * 100)} %</b></div>`;
      return titreTuile("📊", "Avancement réel", lienTuile("Saisir", `data-act="pl-vue" data-id="jalons" data-module="planif"`))
        + barre("Réalisé", AR.reel, AR.reel < AR.prevu - .03 ? "retard" : "ok") + barre("Prévu", AR.prevu, "prevu")
        + `<p style="margin:6px 0 8px;font-size:.88rem">${libEcartAv(AR)}</p>`
        + (AR.source === "phases" ? pl.phases.filter(ph => ph.debut && ph.fin).map(ph => `<div class="tu-ph"><span>${esc(tronque(ph.nom, 22))}</span><span class="ph-barre"><i style="width:${Math.min(100, +ph.reel || 0)}%"></i><b style="left:${Math.round(prevuPhase(ph) * 100)}%"></b></span><small>${+ph.reel || 0} %</small></div>`).join("") : `<p class="muted" style="font-size:.8rem;margin:0">D'après le backlog importé.</p>`);
    };
    // 🎯 Objectifs du projet
    T.objectifs = () => { const O = lignes(p.objectifs).length ? objectifsSuivis(p) : []; const nOk = O.filter(o => o.statut === "ok").length;
      return titreTuile("🎯", `Objectifs${O.length ? ` <span class="pill ${nOk === O.length ? "ok" : "soft"}">${nOk}/${O.length}</span>` : ""}`, p.planning?.methode ? lienTuile("Mettre à jour", `data-act="pl-vue" data-id="gonogo" data-module="planif"`) : "")
        + (O.length ? O.map(o => `<div class="tu-ligne"><span>${o.statut ? ETATS_OBJ[o.statut][0] : "⚪"}</span><span style="flex:1;min-width:0"><b>${esc(o.texte)}</b><small>${o.cible ? `cible ${esc(o.cible)}` : "cible à définir"}${o.actuel ? ` · aujourd'hui : ${esc(o.actuel)}` : ""}</small></span></div>`).join("")
          : `<p class="muted">Aucun objectif mesurable. <span class="link" data-act="module" data-id="identite">Les ajouter dans la fiche →</span></p>`);
    };
    // ⏱️ Temps passé
    T.temps = () => {
      if (!opt(p, "charge")) return titreTuile("⏱️", "Temps passé") + `<p class="muted">Activez le module « Charge » dans la fiche d'identité pour suivre les jours prévus et passés.</p>`;
      const mois = t.slice(0, 7); const P = chargeDe(p), Rl = chargeReelDe(p); const I = p.interlocuteurs;
      const somme = (C, f) => I.reduce((n, i) => n + Object.entries(C[i.id] || {}).filter(([m]) => f(m)).reduce((k, [, v]) => k + num(v), 0), 0);
      const passe = somme(Rl, () => true); const prevuAuj = somme(P, m => m <= mois); const prevuTot = somme(P, () => true);
      const ecarts = I.map(i => { const r = Object.entries(Rl[i.id] || {}).reduce((n, [, v]) => n + num(v), 0); const pv = Object.entries(P[i.id] || {}).filter(([m]) => Rl[i.id]?.[m] != null).reduce((n, [, v]) => n + num(v), 0); return { i, ec: r - pv }; }).filter(x => Math.abs(x.ec) >= 1).sort((x, y) => y.ec - x.ec);
      const fj = v => new Intl.NumberFormat(localeTag()).format(Math.round(v * 10) / 10);
      return titreTuile("⏱️", "Temps passé", lienTuile("Saisir", `data-act="pp-chvue" data-id="reel" data-module="identite"`))
        + `<div class="mini-kpis"><div><b>${fj(passe)} j</b><span>passés</span></div><div><b>${fj(prevuAuj)} j</b><span>prévus à ce jour</span></div><div class="${passe > prevuAuj + 1 ? "danger" : ""}"><b>${prevuTot ? Math.round(passe / prevuTot * 100) : 0} %</b><span>du prévu total (${fj(prevuTot)} j)</span></div></div>`
        + (ecarts.length ? ecarts.slice(0, 4).map(x => `<div class="tu-ligne"><span>👤</span><span style="flex:1;min-width:0"><b>${esc(personne(x.i.personneId)?.nom || "?")}</b><small>${esc(x.i.role)}</small></span><span class="${x.ec > 0 ? "txt-danger" : "txt-ok"}">${x.ec > 0 ? "+" : ""}${fj(x.ec)} j</span></div>`).join("")
          : `<p class="muted" style="font-size:.84rem;margin:6px 0 0">${passe ? "Pas d'écart notable avec le prévu." : "Aucun temps saisi pour l'instant."}</p>`);
    };
    // ✅ Réunions à préparer (15 prochains jours)
    T.preparation = () => { const pl = p.planning; const nums = pl ? numerosCopil(pl) : new Map();
      const L = (pl?.reunions || []).filter(r => !r.annulee && r.date > t && r.date <= addJ(t, 15) && !(TYPES_REU[r.type]?.agile)).sort((x, y) => x.date.localeCompare(y.date));
      const pretes = L.filter(r => r.prepareeLe).length;
      return titreTuile("✅", `Réunions à préparer${L.length ? ` <span class="pill ${pretes === L.length ? "ok" : "soft"}">${pretes}/${L.length} prête(s)</span>` : ""}`, lienTuile("Toutes", `data-act="in-vue" data-id="reunions" data-module="instances"`))
        + (L.length ? L.slice(0, 6).map(r => { const [lib, cls] = statutCR(r); const T2 = TYPES_REU[r.type] || TYPES_REU.libre; return `<div class="tu-ligne clic" data-act="cr-ouvrir" data-id="${r.id}" data-module="instances"><span class="date-chip" style="font-size:.72rem;padding:3px 6px">${fmtJM(r.date)}</span><span style="flex:1;min-width:0"><b>${T2.emoji} ${esc(titreReu(r, nums))}</b></span><span class="pill ${cls}">${lib}</span></div>`; }).join("")
          : `<p class="muted">Aucune réunion dans les 15 prochains jours (hors cérémonies agiles).</p>`);
    };
    T.retex = () => { const R = retexDe(p);
      return titreTuile("🎓", "Retex", lienTuile("Ouvrir", `data-act="module" data-id="retex"`))
        + `<div class="mini-kpis" style="grid-template-columns:1fr 1fr"><div><b>${R.filter(x => x.nature === "positif").length}</b><span>bien marché</span></div><div><b>${R.filter(x => x.nature !== "positif").length}</b><span>à améliorer</span></div></div>`
        + (R.length ? R.slice().sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 3).map(x => `<div class="tu-ligne"><span>${x.nature === "positif" ? "👍" : "🔧"}</span><span style="flex:1;min-width:0"><b>${esc(x.constat)}</b><small>${esc(x.categorie)}</small></span></div>`).join("") : `<p class="muted" style="margin:0">Aucun enseignement pour l'instant.</p>`); };
    // 📌 À faire aujourd'hui (pour ce projet)
    T.sante = () => tuileSante(p);
    T.aujourdhui = () => {
      const X = aFaireAujourdhui().find(x => x.p.id === p.id);
      const go = (k, id) => `data-act="aj-go" data-p="${p.id}" data-k="${k}" data-id="${id}"`;
      const ligne = (k, id, ic, txt, sous, pill = "") => `<div class="tu-ligne clic" ${go(k, id)}><span>${ic}</span><span style="flex:1;min-width:0"><b>${txt}</b>${sous ? `<small>${sous}</small>` : ""}</span>${pill}</div>`;
      const action = x => `<div class="tu-ligne"><button class="check" data-act="dc-fait" data-id="${x.a.id}" aria-label="Marquer comme faite"></button><span class="clic" style="flex:1;min-width:0" data-act="dc-edit" data-id="${x.a.id}"><b>${esc(x.a.texte)}</b><small>${x.a.responsable ? esc(x.a.responsable) + " · " : ""}${x.a.echeance < t ? `<span class="txt-danger">${diffJ(x.a.echeance, t)} j de retard</span>` : "aujourd'hui"}</small></span></div>`;
      const L = X ? [
        ...(X.sante || []).map(a => `<div class="tu-ligne clic" data-act="es-go" data-p="${p.id}" data-m="${a.go[0]}" data-s="${a.go[1] || ""}"><span class="tu-pt-r" aria-hidden="true"></span><span style="flex:1;min-width:0"><b>${esc(a.constat)}</b><small>Hors limites · ${esc(a.corriger)}</small></span></div>`),
        ...X.reunions.map(({ r, titre }) => ligne("reunion", r.id, (TYPES_REU[r.type] || TYPES_REU.libre).emoji, `${heureOk(r.heure).replace(":", "h")} · ${esc(titre)}`, "Réunion aujourd'hui")),
        ...X.jalons.map(j => ligne("jalon", j.id, "◆", esc(j.nom), "Jalon prévu aujourd'hui")),
        ...(pl ? pl.jalons.filter(j => j.date && j.date < t && !j.atteint).sort((a, b) => a.date.localeCompare(b.date)).map(j => ligne("jalon", j.id, "◆", esc(j.nom), `Prévu le ${fmtDate(j.date)} : est-il atteint ?`, `<span class="pill danger">${diffJ(j.date, t)} j</span>`)) : []),
        ...X.l8.mep.map(x => ligne("mep", x.id, "🚀", `${x.heure ? heureOk(x.heure).replace(":", "h") + " · " : ""}${esc(x.lib)}`, "Mise en production")),
        ...X.l8.form.map(s => ligne("formation", s.id, "🧑‍🏫", `Formation : ${esc(s.titre)}`, nbTxt(s.inscrits.length, "inscrit", "inscrits"))),
        ...X.l8.pres.map(s => ligne("formation", s.id, "✍️", `Saisir les présences : ${esc(s.titre)}`, `Session du ${fmtDate(s.date)}`)),
        ...X.retard.map(action), ...X.jour.map(action),
        ...X.crs.map(({ r, titre }) => ligne("cr", r.id, "📝", `${r.cr ? "Finaliser" : "Rédiger"} le CR · ${esc(titre)}`, `Réunion du ${fmtDate(r.date)}`)),
        ...X.statuer.map(({ r, titre }) => ligne("statuer", r.id, "⚖️", `Statuer sur le ${esc(titre)}`, "")),
        ...X.flash.map(() => ligne("flash", "x", "📰", "Envoyer le flash report", "Rappel du vendredi")),
        ...X.renouv.filter(x => x.echeance && x.echeance <= t).map(x => ligne("renouv", x.id, "🔁", `Renouveler : ${esc(x.libelle)}`, `Échéance le ${fmtDate(x.echeance)}`)),
        ...X.docs.map(d => ligne("livrable", d.id, "📚", esc(d.titre), STATUTS_DOC[d.statut]?.[0] || "")),
        ...X.revues.map(r => ligne("risque", r.id, "🔁", `Revoir le risque ${esc(r.titre)}`, `Revue prévue le ${fmtDate(r.revue)}`)),
      ] : [];
      return titreTuile("📌", `À faire aujourd'hui${L.length ? ` <span class="pill danger">${L.length}</span>` : ""}`, `<span class="muted" style="font-size:.8rem">${fmtCourt(t)}</span>`)
        + (L.length ? L.slice(0, 6).join("") + (L.length > 6 ? `<p class="muted" style="font-size:.8rem;margin:6px 0 0">… et ${L.length - 6} autre(s) · <span class="link" data-act="aujourdhui">tout voir</span></p>` : "") : (() => { let o = 0; try { o = bilanSante(p).alertes.filter(a => a.niv === "o").length; } catch (_) {} return o ? `<p class="muted" style="margin:0">Rien d'urgent aujourd'hui. ${o > 1 ? `${o} écarts` : "1 écart"} à surveiller : <span class="link" data-act="es-go" data-p="${p.id}" data-m="mine" data-s="alertes">voir les écarts à traiter</span>.</p>` : `<p class="rp2-ok">Rien n'arrive à échéance aujourd'hui, rien en retard 🌤️</p>`; })());
    };
    // 🧭 Coach : les prochaines choses à faire de l'étape en cours
    T.coach = () => { const A = etapesActives(p); const clos = enTimeline(p) && A.length && rangCourant(p, A) >= A.length; const e = clos ? null : etapeCoachCourante(p);
      const lien = lienTuile(window.I18N?.t("dashboard.coachAll") || "Tout le coach", `data-act="ck-vue" data-id="coach"`);
      if (!e) return titreTuile("🧭", "Coach", lien) + `<p class="muted">${clos ? "Projet clos : toutes les étapes sont terminées 🏁" : "Pas d'étape en cours."}</p>`;
      const P = pasCoach(p, e); const R = P.filter(x => !x.fait); const nF = P.length - R.length;
      return titreTuile("🧭", `Coach · ${e.emoji} ${esc(e.court || e.nom)}`, lien)
        + `<div class="tu-coach-av"><div class="progress"><div style="width:${P.length ? nF / P.length * 100 : 0}%"></div></div><small class="muted">${nF} / ${P.length} fait${pl_(nF)}</small></div>`
        + (R.length ? R.slice(0, 4).map((x, i) => `<div class="tu-ligne ${i === 0 ? "tu-coach-1" : ""}"><input type="checkbox" data-act="co-check" data-id="${esc(x.cle)}" title="C'est fait"><span style="flex:1;min-width:0"><b>${esc(x.lib)}</b>${i === 0 ? `<small>👉 ${window.I18N?.t("dashboard.nextStep") || "Prochaine chose à faire"}</small>` : ""}</span>${x.lien ? lienCoach(x.lien, x.lien[0] === "tpl" ? "Template" : "Ouvrir") : ""}</div>`).join("")
          + (R.length > 4 ? `<p class="muted" style="font-size:.8rem;margin:6px 0 0">… et ${R.length - 4} autre(s) · <span class="link" data-act="ck-vue" data-id="coach">voir le coach</span></p>` : "")
          : `<p class="rp2-ok">Tout est fait pour cette étape ✅</p>`); };
    // 📓 Journal de bord : la note du jour, écrite depuis la vue d'ensemble
    T.journal = () => { const x = noteDuJour(p); const D = journalDe(p).filter(y => y.date !== t && (y.texte || "").trim()).sort((a, b) => b.date.localeCompare(a.date))[0];
      return titreTuile("📓", "Journal de bord", lienTuile("Tout le journal", `data-act="ck-vue" data-id="journal"`))
        + `<textarea class="inp tu-journal" rows="4" data-jn-txt="${x.id}" placeholder="La note du jour : un appel, une info, un engagement pris à l'oral…">${esc(x.texte)}</textarea>`
        + (D ? `<small class="muted">Dernière note : ${fmtDate(D.date)} · ${esc(tronque(D.texte.replace(/\n/g, " "), 70))}</small>` : ""); };
    // 🚀 Mise en production
    T.mep = () => { const M = mepDe(p); const j = jalonDeMep(p); const L = tachesMep(M); const auj = L.filter(x => x.date === t); const n = j ? diffJ(t, j.date) : null;
      return titreTuile("🚀", "Mise en production", lienTuile("Plan", `data-act="pl-vue" data-id="mep" data-module="planif"`))
        + (j ? `<div class="av-tete"><b>${n > 0 ? `J-${n}` : n === 0 ? "Jour J" : `J+${-n}`}</b><span>${esc(j.nom)} · ${fmtDate(j.date)}</span></div>` : `<p class="muted">Aucun jalon de mise en production.</p>`)
        + `<div class="av-ligne"><span class="av-lib">Étapes faites</span><span class="av-val"><b>${L.filter(x => x.statut === "fait").length} / ${L.length}</b></span></div><div class="av-ligne"><span class="av-lib">Intervenants</span><span class="av-val"><b>${M.intervenants.length}</b></span></div>`
        + auj.slice(0, 4).map(x => `<div class="tu-ligne"><span>${STATUTS_MEP[x.statut || ""][0]}</span><span style="flex:1;min-width:0"><b>${x.heure ? esc(x.heure) + " · " : ""}${esc(x.lib)}</b></span></div>`).join(""); };
    // 🧪 Tests & anomalies
    T.qualite = () => { const Q = qualiteDe(p); const lien = lienTuile("Voir", `data-act="module" data-id="qualite"`);
      const ext = [Q.tests.mode === "externe" && Q.tests.lien && lienExt(Q.tests.lien, `🧪 ${Q.tests.outil || "Outil de test"}`), Q.anomalies.mode === "externe" && Q.anomalies.lien && lienExt(Q.anomalies.lien, `🐞 ${Q.anomalies.outil || "Suivi des anomalies"}`)].filter(Boolean).map(x => `<div class="tu-ligne">${x}</div>`).join("");
      const C = Q.cas; const R = Q.tests.resume; const O = Q.anos.filter(anoOuverte); const b = O.filter(a => a.gravite === "bloquante").length; const g = p.gonogo?.anomalies;
      const tests = Q.tests.mode === "ici" ? (C.length ? `<b>${C.filter(c => c.statut).length} / ${C.length}</b> · ${C.filter(c => c.statut === "ok").length} ✅ ${C.filter(c => c.statut === "ko").length} ❌` : "—") : (R.total ? `<b>${R.joues || 0} / ${R.total}</b>` : "—");
      const anos = anosAuto(p) ? `<b>${O.length}</b>${b ? ` · <span class="txt-danger">${b} bloquante${pl_(b)}</span>` : ""}` : g?.majLe ? `<b>${nbr(g.bloquantes) + nbr(g.majeures) + nbr(g.mineures)}</b>${nbr(g.bloquantes) ? ` · <span class="txt-danger">${nbr(g.bloquantes)} bloquante${pl_(nbr(g.bloquantes))}</span>` : ""}` : "—";
      return titreTuile("🧪", "Tests & anomalies", lien) + `<div class="av-ligne"><span class="av-lib">Cas de test joués</span><span class="av-val">${tests}</span></div><div class="av-ligne"><span class="av-lib">Anomalies ouvertes</span><span class="av-val">${anos}</span></div>` + ext; };
    // 🧑‍🏫 Formation
    T.formation = () => { const F = formationDe(p); const L = F.sessions.filter(s => s.date >= t).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
      const P = F.sessions.filter(s => s.date && s.date < t).flatMap(s => s.inscrits || []).filter(i => i.present != null); const m = moyenne(F.sessions.flatMap(notesSession));
      return titreTuile("🧑‍🏫", "Formation", lienTuile("Plan de formation", `data-act="module" data-id="formation"`))
        + `<div class="av-ligne"><span class="av-lib">Présence</span><span class="av-val"><b>${P.length ? Math.round(P.filter(i => i.present).length / P.length * 100) + " %" : "—"}</b></span></div><div class="av-ligne"><span class="av-lib">Satisfaction</span><span class="av-val"><b>${etoiles(m)}</b></span></div>`
        + (L.length ? L.map(s => `<div class="tu-ligne clic" data-act="fm-ouvrir-tuile" data-id="${s.id}"><span>📅</span><span style="flex:1;min-width:0"><b>${esc(s.titre)}</b><small>${fmtCourt(s.date)} · ${nbTxt(s.inscrits.length, "inscrit", "inscrits")}</small></span></div>`).join("") : `<p class="muted" style="margin:6px 0 0">Aucune session à venir.</p>`); };
    // 🔧 MCO
    T.mco = () => { const M = mcoDe(p); const B = M.backlog.filter(x => ["retenu", "planifie"].includes(x.statut));
      return titreTuile("🔧", "MCO", lienTuile("Voir", `data-act="module" data-id="mco"`))
        + [["stats", "📊", "Statistiques d'utilisation"], ["ticketing", "🎫", "Outil de ticketing"], ["supervision", "🖥️", "Supervision"]].filter(([k]) => M.liens[k]).map(([k, e, l]) => `<div class="tu-ligne"><span>${e}</span>${lienExt(M.liens[k], l)}</div>`).join("")
        + `<div class="av-ligne"><span class="av-lib">${esc(M.lot.nom)}${M.lot.date ? ` · ${fmtDate(M.lot.date)}` : ""}</span><span class="av-val"><b>${B.length}</b> retenu${pl_(B.length)}</span></div>`; };
    // 📰 Flash report
    T.flash = () => { const L = lundiDe(t); const F = p.flash?.[L]; const m = F?.meteo?.global;
      return titreTuile("📰", "Flash report", lienTuile(F?.envoyeLe ? "Voir" : "Préparer", `data-act="ck-vue" data-id="flash"`))
        + `<div class="av-tete"><b>${m ? METEO[m][0] : "—"}</b><span>${m ? METEO[m][1] : "Météo de la semaine à renseigner"}</span></div>`
        + `<p style="margin:6px 0 0;font-size:.88rem">${F?.envoyeLe ? `<span class="rp2-ok">✓ Envoyé le ${fmtDate(F.envoyeLe)}</span>` : `<span class="muted">Semaine du ${fmtDate(L)} · pas encore envoyé${p.flashRappel ? " · rappel le vendredi" : ""}</span>`}</p>`; };
    // 🎯 Risques et problèmes (fusion : risques, top risques, problèmes)
    T.radar = () => { const st = statsRisques(p); const R = st.ouverts.slice().sort((a, b) => crit(b) - crit(a)).slice(0, 3); const O = problemesOuverts(p);
      return titreTuile("🎯", "Risques et problèmes", lienTuile("Registre", `data-act="vue" data-id="registre" data-module="risques"`))
        + `<div class="mini-kpis"><div><b>${st.ouverts.length}</b><span>ouverts</span></div><div class="${st.critiques.length ? "warn" : ""}"><b>${st.critiques.length}</b><span>élevés ou critiques</span></div><div class="${O.length ? "danger" : ""}"><b>${O.length}</b><span>problème(s)</span></div></div>`
        + (st.ouverts.length ? miniMatrice(st.ouverts) : `<p class="muted">Aucun risque ouvert. <span class="link" data-act="vue-risques" data-id="catalogue">Ouvrir le catalogue</span></p>`)
        + R.map(x => `<div class="tu-ligne clic" data-act="open" data-id="${x.id}"><span class="crit ${niveau(crit(x))}">${crit(x)}</span><span style="flex:1;min-width:0"><b>${esc(x.titre)}</b></span></div>`).join("")
        + O.slice(0, 2).map(x => `<div class="tu-ligne clic" data-act="open" data-id="${x.id}"><span>💥</span><span style="flex:1;min-width:0"><b>${esc(x.titre || "Problème")}</b><small>${x.avereLe ? `ouvert depuis ${diffJ(x.avereLe, t)} j` : "problème ouvert"}</small></span></div>`).join(""); };
    // 📅 Jalons et échéances (fusion)
    T.agenda = () => {
      const L = [
        ...(pl ? pl.jalons.filter(j => j.date && !j.atteint && j.date >= t).map(j => ({ d: j.date, ic: "◆", txt: j.nom, sous: glissement(j) ? `<span class="${glissement(j) > 0 ? "txt-danger" : "txt-ok"}">${glissement(j) > 0 ? "+" : ""}${glissement(j)} j</span>` : "jalon", attrs: `data-act="pl-vue" data-id="jalons" data-module="planif"`, jalon: true })) : []),
        ...prochainsPlanning(p).filter(e => e.type !== "jalon" && !TYPES_REU[e.type]?.agile).map(e => ({ ...e, attrs: e.planif ? `data-act="pl-open" data-k="${e.planif}" data-id="${e.id}"` : `data-act="open" data-id="${e.id}"` })),
        ...actionsToutes(p).filter(x => !x.a.fait && x.a.echeance && x.a.echeance >= t).map(x => ({ d: x.a.echeance, ic: x.r ? "🛠️" : "✅", txt: x.a.texte, sous: x.lib, attrs: `data-act="dc-edit" data-id="${x.a.id}"` })),
        ...p.risques.filter(x => !CLOS.has(x.statut) && x.revue && x.revue >= t).map(x => ({ d: x.revue, ic: "🔁", txt: `Revue du risque R${numero(x)}`, sous: x.titre, attrs: `data-act="open" data-id="${x.id}"` })),
      ].sort((a, b) => a.d.localeCompare(b.d) || (b.jalon ? 1 : 0) - (a.jalon ? 1 : 0)).slice(0, 6);
      return titreTuile("📅", "Jalons et échéances", lienTuile("Planning", `data-act="module" data-id="planif"`))
        + (L.length ? L.map(e => `<div class="tu-ligne clic ${e.jalon ? "tu-jalon" : ""}" ${e.attrs}><span class="tu-date">${fmtCourt(e.d)}</span><span>${e.ic}</span><span style="flex:1;min-width:0"><b>${esc(e.txt || "")}</b>${e.sous ? `<small>${e.jalon ? e.sous : esc(String(e.sous).replace(/<[^>]+>/g, ""))}</small>` : ""}</span></div>`).join("") : `<p class="muted">Rien à venir.</p>`); };
    // 🌤️ Météo et flash report (fusion)
    T.meteoflash = () => { const H = pl ? histoMeteo(pl) : []; const der = H[H.length - 1]; const L = lundiDe(t); const F = p.flash?.[L]; const mf = F?.meteo?.global; const m = mf || der?.m?.global;
      return titreTuile("🌤️", "Météo et flash report", lienTuile(F?.envoyeLe ? "Flash" : "Préparer le flash", `data-act="ck-vue" data-id="flash"`))
        + `<div class="row" style="gap:10px;margin-bottom:6px"><span style="font-size:2rem">${m ? METEO[m][0] : "—"}</span><div><b>${m ? METEO[m][1] : "Météo à renseigner"}</b><div class="muted" style="font-size:.8rem">${mf ? "météo de la semaine" : der ? `copil du ${fmtDate(der.date || der.r?.date || "") || "dernier copil"}` : "elle se saisit au copil ou dans le flash"}</div></div></div>`
        + `<p style="margin:0;font-size:.86rem">${F?.envoyeLe ? `<span class="rp2-ok">✓ Flash envoyé le ${fmtDate(F.envoyeLe)}</span>` : `<span class="muted">📰 Flash de la semaine pas encore envoyé</span>`}</p>`; };
    return T;
  }

  function grilleTuiles(p, existantes) {
    const plus = tuilesEnPlus(p); const D = dispoTuiles();
    const visible = id => { const d = TUILES.find(t => t.id === id); return d && moduleActif(p, d.brique); };
    const html = id => existantes[id] ?? `<div class="panel">${plus[id] ? plus[id]() : ""}</div>`;
    const ctrl = (id, ci, k, nb) => ui.ckPerso ? `<div class="tuile-ctrl"><span class="tuile-poignee" title="Glissez pour déplacer">⠿</span><span class="spacer"></span>
        <button data-act="tu-dep" data-id="${id}" data-dir="g" title="Colonne de gauche" ${ci === 0 ? "disabled" : ""}>‹</button><button data-act="tu-dep" data-id="${id}" data-dir="h" title="Monter" ${k === 0 ? "disabled" : ""}>˄</button><button data-act="tu-dep" data-id="${id}" data-dir="b" title="Descendre" ${k === nb - 1 ? "disabled" : ""}>˅</button><button data-act="tu-dep" data-id="${id}" data-dir="d" title="Colonne de droite" ${ci === D.n - 1 ? "disabled" : ""}>›</button>
        <button data-act="tu-suppr" data-id="${id}" title="Retirer cette tuile">✕</button></div>` : "";
    const tuile = (id, ci, k, nb) => html(id).replace(/^\s*<div class="panel"/, `<div class="panel tuile ${ui.ckPerso ? "tuile-edit" : ""}" data-tuile="${id}" ${ui.ckPerso ? `draggable="true"` : ""}`).replace(/^([^>]*>)/, `$1${ctrl(id, ci, k, nb)}`);
    const nbVisibles = D.cols.flat().filter(visible).length;
    return `
      ${ui.ckPerso ? `<div class="row cp-tools" style="margin:-4px 0 12px;justify-content:flex-end;gap:8px;flex-wrap:wrap">
        ${ui.ckPerso ? `<span class="muted" style="font-size:.84rem;margin-right:auto">Glissez une tuile (poignée ⠿) où vous voulez, dans n'importe quelle colonne, ou utilisez ‹ ˄ ˅ ›.</span>
          <span class="row" style="gap:6px;font-size:.84rem">Colonnes <span class="seg2 tu-nbcols">${[1, 2, 3, 4].map(n => `<button class="${D.n === n ? "on" : ""}" data-act="tu-cols" data-id="${n}">${n}</button>`).join("")}</span></span>
          <button class="btn ghost small" data-act="tu-defaut">↺ Par défaut</button><button class="btn ghost small" data-act="tu-ajout">＋ Ajouter une tuile</button><button class="btn small" data-act="tu-perso">✓ Terminé</button>`
          : ""}
      </div>` : ""}
      ${nbVisibles || ui.ckPerso ? `<div class="dash-cols ${ui.ckPerso ? "edit" : ""}" style="--n:${D.n}">${D.cols.map((col, ci) => { const V = col.filter(visible); return `<div class="dash-col" data-col="${ci}">${V.map((id, k) => tuile(id, ci, k, V.length)).join("")}${ui.ckPerso ? `<div class="dash-col-fin">${V.length ? "" : "Déposez une tuile ici"}</div>` : ""}</div>`; }).join("")}</div>` : ""}
      ${ui.ckPerso || !nbVisibles ? `<button class="panel tuile-plus" data-act="tu-ajout" style="width:100%;margin-top:16px"><span>＋</span>Ajouter une tuile</button>` : ""}`;
  }

  // Glisser-déposer : on attrape une tuile et on la lâche sur une autre ; elle prend sa place
  // Déplacement des tuiles : la tuile saisie se place, en direct, dans la colonne survolée et à la hauteur du pointeur ;
  // les autres glissent à leur nouvelle place (animation) ; la disposition est enregistrée au lâcher.
  let tuileGlissee = null, deposee = false;
  function animerTuiles(changer) {
    const T = $$(".dash-cols .tuile"); const avant = new Map(T.map(t => [t, t.getBoundingClientRect()]));
    changer();
    T.forEach(t => {
      const a = avant.get(t), b = t.getBoundingClientRect(); const dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      t.style.transition = "none"; t.style.transform = `translate(${dx}px, ${dy}px)`;
      requestAnimationFrame(() => requestAnimationFrame(() => { t.style.transition = "transform .28s cubic-bezier(.2, .8, .2, 1)"; t.style.transform = ""; }));
    });
  }
  // disposition lue à l'écran (les tuiles masquées, d'un module désactivé, restent dans leur colonne)
  function dispoDeLaGrille() {
    const D = dispoTuiles(); const vus = new Set($$(".dash-cols .tuile").map(t => t.dataset.tuile));
    return { n: D.n, cols: $$(".dash-cols .dash-col").map((c, i) => [...[...c.querySelectorAll(":scope > .tuile")].map(t => t.dataset.tuile), ...(D.cols[i] || []).filter(id => !vus.has(id))]) };
  }
  document.addEventListener("dragstart", e => {
    const t = e.target.closest?.(".tuile-edit"); if (!t) return;
    tuileGlissee = t.dataset.tuile; deposee = false;
    e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", tuileGlissee); } catch (_) {}
    setTimeout(() => { t.classList.add("glisse"); $(".dash-cols")?.classList.add("tri"); }, 0); // après la capture de l'image fantôme
  });
  document.addEventListener("dragover", e => {
    if (!tuileGlissee) return;
    const col = e.target.closest?.(".dash-col"); if (!col) return;
    e.preventDefault(); e.dataTransfer.dropEffect = "move";
    const g = $(`.dash-cols [data-tuile="${tuileGlissee}"]`); if (!g) return;
    // place d'insertion : avant la première tuile de la colonne dont le milieu est sous le pointeur
    const autres = [...col.querySelectorAll(":scope > .tuile")].filter(t => t !== g);
    const avant = autres.find(t => { const r = t.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; }) || col.querySelector(":scope > .dash-col-fin");
    if (g.parentElement === col && (g.nextElementSibling === avant || (!avant && !g.nextElementSibling))) return; // déjà à cette place
    animerTuiles(() => { if (avant) col.insertBefore(g, avant); else col.appendChild(g); });
  });
  document.addEventListener("drop", e => {
    if (!tuileGlissee || !e.target.closest?.(".dash-cols")) return;
    e.preventDefault(); deposee = true; enregistrerDispo(dispoDeLaGrille());
  });
  document.addEventListener("dragend", () => {
    if (!tuileGlissee) return;
    const ok = deposee; tuileGlissee = null;
    $$(".tuile.glisse").forEach(x => x.classList.remove("glisse")); $(".dash-cols")?.classList.remove("tri");
    setTimeout(render, ok ? 300 : 0); // lâché hors de la grille : retour à la disposition enregistrée
  });

  function ouvrirCatalogueTuiles() {
    const p = proj(); const choisies = tuilesChoisies();
    const groupes = MODULES.filter(m => TUILES.some(t => t.brique === m.id)).map(m => ({ m, L: TUILES.filter(t => t.brique === m.id) }));
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">＋ Ajouter une tuile</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <p class="muted" style="margin:0">Les tuiles sont rangées par brique du cockpit. Une tuile ajoutée se place en bas de la colonne la plus courte ; glissez-la ensuite où vous voulez (poignée ⠿).</p>
        ${groupes.map(({ m, L }) => `<div><h4 class="tu-cat">${m.emoji} ${m.nom}${moduleActif(p, m.id) ? "" : ` <span class="muted" style="font-weight:400">· module désactivé pour ce projet</span>`}</h4>
          ${L.map(t => { const on = choisies.includes(t.id); return `<div class="tu-choix ${on ? "on" : ""}"><span class="tu-ic">${t.emoji}</span><div style="flex:1;min-width:0"><b>${t.nom}</b><div class="muted" style="font-size:.8rem">${t.desc}</div></div>
            ${on ? `<button class="btn ghost small" data-act="tu-suppr" data-id="${t.id}" data-modal="1">✓ Affichée · retirer</button>` : `<button class="btn small" data-act="tu-plus" data-id="${t.id}">＋ Ajouter</button>`}</div>`; }).join("")}</div>`).join("")}
      </div>
      <div class="modal-foot"><span class="muted" style="font-size:.82rem">Votre sélection vaut pour tous vos projets.</span><button class="btn" data-act="close-modal">Fermer</button></div>`);
  }

  document.addEventListener("click", e => {
    const el = e.target.closest?.("[data-act]"); if (!el || !/^tu-/.test(el.dataset.act)) return;
    e.stopPropagation();
    const { act, id } = el.dataset; let L = tuilesChoisies().slice();
    switch (act) {
      case "tu-rapport": ouvrirRapportPartage(proj()); return;
      case "tu-perso": ui.ckPerso = !ui.ckPerso; render(); return;
      case "tu-ajout": ouvrirCatalogueTuiles(); return;
      case "tu-plus": { const D = dispoTuiles(); if (!D.cols.flat().includes(id)) { const c = D.cols.reduce((m, x, i) => x.length < D.cols[m].length ? i : m, 0); D.cols[c].push(id); } enregistrerDispo(D); render(); ouvrirCatalogueTuiles(); toast("＋ Tuile ajoutée en bas de la colonne la plus courte"); return; }
      case "tu-suppr": { const D = dispoTuiles(); D.cols = D.cols.map(c => c.filter(x => x !== id)); enregistrerDispo(D); render(); if (el.dataset.modal) ouvrirCatalogueTuiles(); return; }
      case "tu-cols": { const D = dispoTuiles(); const n = +id; const cols = Array.from({ length: n }, (_, i) => D.cols[i] ? D.cols[i].slice() : []); D.cols.slice(n).forEach(c => cols[n - 1].push(...c)); enregistrerDispo({ n, cols }); render(); return; }
      case "tu-dep": {
        const t = $(`.dash-cols [data-tuile="${id}"]`); if (!t) return; const dir = el.dataset.dir; const col = t.parentElement;
        animerTuiles(() => {
          if (dir === "h") { const v = t.previousElementSibling; if (v?.classList.contains("tuile")) v.before(t); }
          else if (dir === "b") { const v = t.nextElementSibling; if (v?.classList.contains("tuile")) v.after(t); }
          else { const cible = dir === "g" ? col.previousElementSibling : col.nextElementSibling; if (!cible) return; const k = [...col.querySelectorAll(":scope > .tuile")].indexOf(t); const L = cible.querySelectorAll(":scope > .tuile"); cible.insertBefore(t, L[k] || cible.querySelector(":scope > .dash-col-fin")); }
        });
        enregistrerDispo(dispoDeLaGrille()); setTimeout(render, 300); return;
      }
      case "tu-defaut": if (!confirm("Revenir aux 7 tuiles par défaut, sur 3 colonnes ?")) return; S.tuiles = null; enregistrerDispo(dispoTuiles()); render(); return;
    }
  }, true);

  // ═══════════════ Vue : Tableau de bord
  function vueDashboard() {
    const p = proj(); const rs = p.risques;
    const ouverts = rs.filter(r => !CLOS.has(r.statut));
    const critiques = ouverts.filter(r => crit(r) >= 6);
    const actions = rs.flatMap(r => r.actions.map(a => ({ a, r })));
    const faites = actions.filter(x => x.a.fait).length;
    const retard = actions.filter(x => !x.a.fait && x.a.echeance && x.a.echeance < today());
    const leves = rs.filter(r => r.statut === "leve").length;

    const parCat = CATS.map(c => ({ c, n: ouverts.filter(r => r.cat === c.id).length })).filter(x => x.n).sort((a, b) => b.n - a.n);
    const maxCat = Math.max(1, ...parCat.map(x => x.n));
    const top = [...ouverts].sort((a, b) => crit(b) - crit(a)).slice(0, 6);
    const niveaux = ["critique", "eleve", "modere", "faible"].map(n => ({ n, nb: ouverts.filter(r => niveau(crit(r)) === n).length }));

    return `
      <div class="project-header">
        <div class="project-emoji" style="background:${p.couleur}22" data-mono="${esc(monoProjet(p))}">${esc(p.emoji)}</div>
        <div><h2 style="margin:0">${esc(p.nom)}</h2><div class="muted">${esc(p.description) || "Projet créé le " + fmtDate(p.creeLe)}</div></div>
      </div>
      <div class="kpis">
        <div class="kpi" role="button" tabindex="0" data-act="kpi" data-id="ouverts" title="Voir ces risques dans la matrice" style="--k:#7466c4"><div class="kpi-num">${ouverts.length}</div><div class="kpi-lbl">risques ouverts</div></div>
        <div class="kpi" role="button" tabindex="0" data-act="kpi" data-id="critiques" title="Voir ces risques dans la matrice" style="--k:#c9665f"><div class="kpi-num">${critiques.length}</div><div class="kpi-lbl">élevés ou critiques</div></div>
        <div class="kpi" role="button" tabindex="0" data-act="kpi" data-id="retard" title="Voir ces risques dans la matrice" style="--k:#b9789a"><div class="kpi-num">${retard.length}</div><div class="kpi-lbl">actions en retard</div></div>
        <div class="kpi" role="button" tabindex="0" data-act="kpi" data-id="faites" title="Voir ces risques dans la matrice" style="--k:#5f9e76"><div class="kpi-num">${actions.length ? Math.round(faites / actions.length * 100) : 0}%</div><div class="kpi-lbl">actions réalisées (${faites}/${actions.length})</div></div>
        <div class="kpi" role="button" tabindex="0" data-act="kpi" data-id="leves" title="Voir ces risques dans la matrice" style="--k:#5a9fc9"><div class="kpi-num">${leves}</div><div class="kpi-lbl">risques levés</div></div>
      </div>
      ${rs.length === 0 ? `<div class="empty"><span class="big">🧺</span>Ton projet est vide. Va dans le <span class="link" data-act="vue" data-id="catalogue">catalogue</span> pour y glisser des risques !</div>` : `
      <div class="dash-grid">
        <div class="panel">
          <div class="row" style="margin-bottom:8px"><h3 style="margin:0">🎯 Matrice des risques ouverts</h3><span class="spacer"></span><span class="link" data-act="vue" data-id="matrice">Ouvrir la matrice →</span></div>
          ${miniMatrice(ouverts)}
        </div>
        <div class="panel">
          <h3>🔥 Top risques à surveiller</h3>
          ${top.length ? top.map(r => `
            <div class="top-item" data-act="open" data-id="${r.id}">
              <div class="crit ${niveau(crit(r))}">${crit(r)}</div>
              <div style="flex:1"><b>${esc(r.titre) || "<i>Sans titre</i>"}</b><div class="row" style="margin-top:3px">${catTag(r.cat)} ${statutTag(r.statut)}</div></div>
            </div>`).join("") : `<p class="muted">Aucun risque ouvert 🎉</p>`}
        </div>
        <div class="panel">
          <h3>🌡️ Niveaux de criticité (risques ouverts)</h3>
          ${niveaux.map(x => `<div class="bar-row"><span>${NIV_NOM[x.n]}</span><div class="bar-track"><div class="bar-fill" style="width:${ouverts.length ? x.nb / ouverts.length * 100 : 0}%;background:var(--${x.n})"></div></div><b>${x.nb}</b></div>`).join("")}
          <h3 style="margin-top:20px">🧩 Par catégorie</h3>
          ${parCat.map(x => `<div class="bar-row"><span>${x.c.emoji} ${esc(x.c.nom)}</span><div class="bar-track"><div class="bar-fill" style="width:${x.n / maxCat * 100}%;background:${x.c.couleur}"></div></div><b>${x.n}</b></div>`).join("") || `<p class="muted">—</p>`}
        </div>
        <div class="panel">
          <h3>⏰ Actions en retard</h3>
          ${retard.length ? retard.slice(0, 8).map(({ a, r }) => `
            <div class="top-item" data-act="open" data-id="${r.id}">
              <span style="font-size:1.4rem">⏰</span>
              <div style="flex:1"><b>${esc(a.texte)}</b><div class="muted" style="font-size:.85rem">${esc(r.titre)} · échéance ${fmtDate(a.echeance)}${a.responsable ? " · " + esc(a.responsable) : ""}</div></div>
            </div>`).join("") : `<p class="muted">Rien en retard, bravo ! 🌈</p>`}
        </div>
      </div>`}`;
  }

  function miniMatrice(rs) {
    let h = "";
    for (let pr = 3; pr >= 1; pr--) {
      h += `<div class="mm-axis" title="Probabilité ${PROBA[pr][0]}">P${pr}</div>`;
      for (let g = 1; g <= 3; g++) {
        const inCell = rs.filter(r => r.p === pr && r.g === g);
        h += `<div class="mm-cell cell ${niveau(pr * g)}">
          ${inCell.length ? `<span class="mm-count">${inCell.length}</span>` : ""}
          <div class="mm-dots">${inCell.map(r => `<span class="mm-dot" style="--c:${CAT[r.cat].couleur}" data-act="open" data-id="${r.id}" title="R${numero(r)} · ${esc(r.titre)}">${numero(r)}</span>`).join("")}</div>
        </div>`;
      }
    }
    h += `<div></div>` + [1, 2, 3].map(g => `<div class="mm-axis" title="Gravité ${GRAV[g][0]}">G${g}</div>`).join("");
    return `<div class="mini-matrix">${h}</div>
      <div class="aide-i muted" style="font-size:.78rem;margin-top:6px">Probabilité ↑ × Gravité → · clique sur une pastille pour ouvrir le risque</div>`;
  }

  // ═══════════════ Vue : Catalogue
  function vueCatalogue() {
    const p = proj();
    const chips = [`<button class="chip ${ui.cat === "all" ? "on" : ""}" data-act="cat" data-id="all" title="Toutes les catégories">🌈 Toutes <span class="n">${window.CATALOGUE.length}</span></button>`]
      .concat(CATS.map(c => `<button class="chip ${ui.cat === c.id ? "on" : ""}" style="--c:${c.couleur}" data-act="cat" data-id="${c.id}" title="${esc(c.nom)}">${c.emoji} ${esc(c.court || c.nom)} <span class="n">${window.CATALOGUE.filter(r => r.cat === c.id).length}</span></button>`)).join("");
    return `
      <div class="cat-layout">
        <section>
          <div class="toolbar">
            <input class="search" id="search" type="search" placeholder="🔎 Rechercher un risque (mot-clé, ex : RGPD, migration, départ…)" value="${esc(ui.q)}">
          </div>
          <div class="chips-scroll">
            <button class="chips-arrow left" data-act="chips-scroll" data-id="-1" aria-label="Catégories précédentes">‹</button>
            <div class="chips-track" id="catChips">${chips}</div>
            <button class="chips-arrow right" data-act="chips-scroll" data-id="1" aria-label="Catégories suivantes">›</button>
          </div>
          ${blocRetexRisques(p)}
          ${blocRisquesApproche(p)}
          <div id="catList"></div>
        </section>
        <aside class="dropzone" id="dropzone">
          <div class="dz-head">
            <div class="project-emoji" style="width:44px;height:44px;font-size:1.6rem;background:${p.couleur}22" data-mono="${esc(monoProjet(p))}">${esc(p.emoji)}</div>
            <div style="flex:1"><b>${esc(p.nom)}</b><div class="muted" style="font-size:.85rem">${p.risques.length} risque(s) sélectionné(s)</div></div>
          </div>
          <div class="dz-hint"><span class="big">🧺</span>Glisse-dépose des risques ici</div>
          <div class="dz-list">
            ${[...p.risques].reverse().map(r => `
              <div class="dz-item" style="--c:${CAT[r.cat].couleur}">
                <span>${CAT[r.cat].emoji}</span><span class="t" data-act="open" data-id="${r.id}">${esc(r.titre) || "<i>Sans titre</i>"}</span>
                <button data-act="remove" data-id="${r.id}" title="Retirer du projet">✕</button>
              </div>`).join("")}
          </div>
          <div class="row" style="margin-top:12px">
            <button class="btn small ghost" data-act="perso">✍️ Risque personnalisé</button>
            <span class="spacer"></span>
            <button class="btn small" data-act="vue" data-id="registre">Voir le registre →</button>
          </div>
        </aside>
      </div>`;
  }

  function renderCatList() {
    const box = $("#catList"); if (!box) return;
    const p = proj();
    const dejaRefs = new Map();
    p.risques.forEach(r => r.refId && dejaRefs.set(r.refId, (dejaRefs.get(r.refId) || 0) + 1));
    const q = ui.q.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const match = r => !q || (r.titre + " " + r.description + " " + r.impact + " " + CAT[r.cat].nom).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(q);
    const groups = CATS.filter(c => ui.cat === "all" || ui.cat === c.id).map(c => ({ c, items: window.CATALOGUE.filter(r => r.cat === c.id && match(r)) })).filter(g => g.items.length);
    const plie = estEss() && !q && ui.cat === "all"; // thème « À l'essentiel » : catégories repliées tant qu'on ne cherche rien
    box.innerHTML = groups.length ? groups.map(({ c, items }) => `
      <${plie ? "details" : "div"} class="cat-group ${plie ? "es-replie es-cat-plie" : ""}">
        <${plie ? "summary" : "div"} class="cat-group-title"><span class="em" style="--c:${c.couleur}">${c.emoji}</span><h3 style="margin:0">${esc(c.nom)}</h3><span class="pill count-pill">${items.length}</span>${plie ? esIco("chevD") : ""}</${plie ? "summary" : "div"}>
        <div class="cards">
          ${items.map(r => {
            const n = dejaRefs.get(r.id) || 0;
            return `<div class="rcard ${n ? "added" : ""}" draggable="true" data-ref="${r.id}" style="--c:${c.couleur}" title="${esc(r.description)}">
              <div class="rcard-title">${esc(r.titre)}</div>
              <div class="rcard-desc">${esc(r.description)}</div>
              <div class="rcard-foot">
                <span class="mini-score" title="Probabilité suggérée">P${r.p}</span>
                <span class="mini-score" title="Gravité suggérée">G${r.g}</span>
                <span class="crit ${niveau(r.p * r.g)}" style="width:26px;height:26px;font-size:.85rem;border-radius:8px">${r.p * r.g}</span>
                <span class="spacer"></span>
                ${n ? `<span class="pill" style="background:#dcfce7;color:#166534">✓ ${n > 1 ? n + "×" : "ajouté"}</span>` : ""}
                <button class="btn small" data-act="add" data-id="${r.id}" title="Ajouter au projet">＋</button>
              </div>
            </div>`;
          }).join("")}
        </div>
      </${plie ? "details" : "div"}>`).join("") : `<div class="empty"><span class="big">🕵️</span>Aucun risque ne correspond à ta recherche.</div>`;
    if (estEss()) esSansEmojis(box);
  }

  // Ligne de catégories défilante : flèches visibles seulement s'il reste des catégories à voir
  function initChips() {
    const t = $("#catChips"); if (!t) return;
    const maj = () => {
      const box = t.parentElement;
      box.classList.toggle("can-left", t.scrollLeft > 2);
      box.classList.toggle("can-right", t.scrollLeft + t.clientWidth < t.scrollWidth - 2);
    };
    t.addEventListener("scroll", maj, { passive: true });
    t.addEventListener("wheel", e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { t.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    window.addEventListener("resize", maj);
    $(".chip.on", t)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    maj();
  }

  // ═══════════════ Vue : Registre
  function vueRegistre() {
    const p = proj();
    let rs = [...p.risques];
    if (ui.statutFiltre === "ouverts") rs = rs.filter(r => !CLOS.has(r.statut));
    else if (ui.statutFiltre !== "tous") rs = rs.filter(r => r.statut === ui.statutFiltre);
    if (ui.catReg !== "all") rs = rs.filter(r => r.cat === ui.catReg);
    const tri = {
      crit: (a, b) => crit(b) - crit(a),
      cat: (a, b) => CATS.findIndex(c => c.id === a.cat) - CATS.findIndex(c => c.id === b.cat) || crit(b) - crit(a),
      num: (a, b) => numero(a) - numero(b),
      avancement: (a, b) => progression(a) - progression(b),
    }[ui.tri];
    rs.sort(tri);

    const filtres = [{ id: "ouverts", nom: "Ouverts", emoji: "🔓", c: "#7466c4" }, { id: "tous", nom: "Tous", emoji: "🌈", c: "#334155" }, ...STATUTS];
    const catsPresentes = CATS.filter(c => p.risques.some(r => r.cat === c.id));
    return `
      <div class="toolbar">
        <h2 style="margin:0">📋 Registre des risques</h2>
        <span class="spacer"></span>
        <select class="btn ghost" id="triSel" aria-label="Trier">
          <option value="crit" ${ui.tri === "crit" ? "selected" : ""}>Trier : criticité ↓</option>
          <option value="cat" ${ui.tri === "cat" ? "selected" : ""}>Trier : catégorie</option>
          <option value="num" ${ui.tri === "num" ? "selected" : ""}>Trier : numéro</option>
          <option value="avancement" ${ui.tri === "avancement" ? "selected" : ""}>Trier : avancement actions</option>
        </select>
        <button class="btn ghost" data-act="csv">📊 Export CSV</button>
        <button class="btn" data-act="perso">✍️ Risque personnalisé</button>
      </div>
      <div class="chips">${filtres.map(s => `<button class="chip ${ui.statutFiltre === s.id ? "on" : ""}" style="--c:${s.c}" data-act="statutF" data-id="${s.id}">${s.emoji} ${s.nom}</button>`).join("")}</div>
      ${catsPresentes.length > 1 ? `<div class="chips"><button class="chip ${ui.catReg === "all" ? "on" : ""}" data-act="catReg" data-id="all">Toutes catégories</button>${catsPresentes.map(c => `<button class="chip ${ui.catReg === c.id ? "on" : ""}" style="--c:${c.couleur}" data-act="catReg" data-id="${c.id}">${c.emoji} ${esc(c.nom)}</button>`).join("")}</div>` : ""}
      ${p.risques.length === 0 ? `<div class="empty"><span class="big">🧺</span>Aucun risque dans ce projet. <span class="link" data-act="vue" data-id="catalogue">Ouvrir le catalogue</span></div>`
        : rs.length === 0 ? `<div class="empty"><span class="big">🔍</span>Aucun risque pour ce filtre.</div>`
        : `<div class="reg-grid">${rs.map(regCard).join("")}</div>`}`;
  }

  function progression(r) { return r.actions.length ? r.actions.filter(a => a.fait).length / r.actions.length : 0; }

  function tendance(r) {
    const d = crit(r) - (r.initial?.c ?? crit(r));
    if (d < 0) return `<span class="trend down" title="Criticité initiale : ${r.initial.c}">▼ ${-d}</span>`;
    if (d > 0) return `<span class="trend up" title="Criticité initiale : ${r.initial.c}">▲ ${d}</span>`;
    return "";
  }

  function regCard(r) {
    const c = CAT[r.cat]; const pr = progression(r); const done = r.actions.filter(a => a.fait).length;
    return `<div class="reg-card ${CLOS.has(r.statut) ? "closed" : ""}" style="--c:${c.couleur}" data-act="open" data-id="${r.id}">
      <div class="reg-top">
        <div class="crit ${niveau(crit(r))} ${r.critForce ? "forced" : ""}" title="Criticité ${NIV_NOM[niveau(crit(r))]}">${crit(r)}</div>
        <div style="flex:1">
          <div class="muted" style="font-size:.75rem;font-weight:800">R${numero(r)} ${tendance(r)}</div>
          <div class="reg-title">${esc(r.titre) || "<i>Sans titre</i>"}</div>
        </div>
      </div>
      <div class="row">${catTag(r.cat)} ${statutTag(r.statut)}</div>
      <div class="row muted" style="font-size:.82rem">
        <span>${PROBA[r.p][1]} P : ${PROBA[r.p][0]}</span><span>${GRAV[r.g][1]} G : ${GRAV[r.g][0]}</span>
        ${r.responsable ? `<span>👤 ${esc(r.responsable)}</span>` : ""}
      </div>
      <div>
        <div class="row" style="font-size:.8rem;font-weight:700;margin-bottom:4px"><span>Actions</span><span class="spacer"></span><span>${done}/${r.actions.length}</span></div>
        <div class="progress"><div style="width:${pr * 100}%"></div></div>
      </div>
    </div>`;
  }

  const catTag = id => `<span class="pill cat-tag" style="--c:${CAT[id].couleur}"><span class="dot"></span>${esc(CAT[id].nom)}</span>`;
  const statutTag = id => `<span class="pill" style="background:${STATUT[id].c}22;color:${STATUT[id].c}">${STATUT[id].emoji} ${STATUT[id].nom}</span>`;

  // ═══════════════ Vue : Matrice
  const SURLIGNAGES = {
    ouverts:   { label: "risques ouverts", test: r => !CLOS.has(r.statut) },
    critiques: { label: "risques ouverts élevés ou critiques", test: r => !CLOS.has(r.statut) && crit(r) >= 6 },
    retard:    { label: "risques ayant au moins une action en retard", test: r => r.actions.some(a => !a.fait && a.echeance && a.echeance < today()) },
    faites:    { label: "risques ayant au moins une action réalisée", test: r => r.actions.some(a => a.fait) },
    leves:     { label: "risques levés", test: r => r.statut === "leve" },
  };

  function vueMatrice() {
    const p = proj();
    const sl = ui.surligne && SURLIGNAGES[ui.surligne];
    const hl = r => !sl || sl.test(r);
    const rs = p.risques.filter(r => !(ui.masquerClos && CLOS.has(r.statut) && !(sl && sl.test(r))));
    const nbHl = sl ? p.risques.filter(sl.test).length : 0;
    let cells = "";
    for (let pr = 3; pr >= 1; pr--) {
      cells += `<div class="axis-y">${PROBA[pr][1]} ${PROBA[pr][0]}<small>P${pr}</small></div>`;
      for (let g = 1; g <= 3; g++) {
        const inCell = rs.filter(r => r.p === pr && r.g === g);
        cells += `<div class="cell ${niveau(pr * g)}" data-p="${pr}" data-g="${g}">
          <span class="cell-score">${pr * g}</span>
          ${inCell.map(r => `<span class="mchip ${CLOS.has(r.statut) ? "closed" : ""} ${sl ? (hl(r) ? "hl" : "dim") : ""}" draggable="true" data-risk="${r.id}" data-act="open" data-id="${r.id}" style="--c:${CAT[r.cat].couleur}" title="${esc(r.titre)} — ${STATUT[r.statut].nom}">
            <span class="num">${numero(r)}</span><span class="t">${esc(r.titre) || "Sans titre"}</span></span>`).join("")}
        </div>`;
      }
    }
    cells += `<div></div>` + [1, 2, 3].map(g => `<div class="axis-x">${GRAV[g][1]} ${GRAV[g][0]}<small>G${g}</small></div>`).join("");

    const legende = [...rs].sort((a, b) => numero(a) - numero(b));
    return `
      <div class="toolbar">
        <h2 style="margin:0">🎯 Matrice des risques</h2>
        <span class="muted">Probabilité ↑ × Gravité → · glisse une pastille pour la ré-évaluer</span>
        <span class="spacer"></span>
        <label class="row" style="font-weight:700;cursor:pointer"><input type="checkbox" id="masquerClos" ${ui.masquerClos ? "checked" : ""}> Masquer levés / acceptés</label>
      </div>
      ${sl ? `<div class="hl-banner" style="--k:${{ ouverts: "#7466c4", critiques: "#c9665f", retard: "#b9789a", faites: "#5f9e76", leves: "#5a9fc9" }[ui.surligne]}">
        <span><b>${nbHl}</b> ${sl.label} mis en évidence${nbHl ? "" : " (aucun pour l'instant)"}</span>
        <span class="spacer"></span><button class="btn small ghost" data-act="clear-hl">✕ Tout afficher</button></div>` : ""}
      ${p.risques.length === 0 ? `<div class="empty"><span class="big">🎯</span>Ajoute des risques depuis le <span class="link" data-act="vue" data-id="catalogue">catalogue</span> pour remplir la matrice.</div>` : `
      <div class="matrix-wrap">
        <div class="matrix">${cells}</div>
        <div class="panel">
          <h3>📌 Légende</h3>
          <div class="row" style="margin-bottom:10px;font-size:.8rem">
            ${["faible", "modere", "eleve", "critique"].map(n => `<span class="pill" style="background:var(--${n});color:${n === "modere" ? "#5c4813" : "white"}">${NIV_NOM[n]}</span>`).join("")}
          </div>
          ${legende.map(r => `<div class="legend-item ${sl ? (hl(r) ? "hl" : "dim") : ""}" data-act="open" data-id="${r.id}" style="--c:${CAT[r.cat].couleur}">
            <span class="num">${numero(r)}</span><span style="flex:1">${esc(r.titre) || "<i>Sans titre</i>"}</span><span class="crit ${niveau(crit(r))}" style="width:26px;height:26px;font-size:.8rem;border-radius:8px">${crit(r)}</span></div>`).join("")}
        </div>
      </div>`}`;
  }

  // ═══════════════ Vue : Synthèse COPIL (vue « diapo » à capturer)
  // le bouton reste visible 4 s, puis s'efface (il réapparaît au survol, en haut à droite) pour ne pas gêner la capture
  let minuteurSortie = null;
  function montrerSortieCapture() { const b = $("#sortieCapture"); if (!b) return; b.classList.remove("hide"); clearTimeout(minuteurSortie); minuteurSortie = setTimeout(() => b.classList.add("hide"), 4000); }
  function quitterCapture() { if (!document.body.classList.contains("capture")) return; document.body.classList.remove("capture"); render(); }

  // ─── Rapport à partager : un seul fichier HTML, lisible dans n'importe quel navigateur, sans l'appli
  function ouvrirRapportPartage(p) {
    const parties = [["fiche", "🪪 Fiche d'identité et étapes", true], ["planning", "🗓️ Frise du projet (dates initiales et revues, écarts)", !!p.planning?.methode], ["tendances", "📈 Tendances", Object.keys(p.tendances || {}).length > 0],
      ["risques", "🎯 Risques", p.risques.length > 0], ["problemes", "💥 Problèmes", p.risques.some(estProbleme)], ["decisions", "⚖️ Décisions", p.decisions.length > 0],
      ["actions", "✅ Actions ouvertes", actionsToutes(p).some(x => !x.a.fait)], ["livrables", "📚 Livrables", (p.livrables || []).length > 0], ["gonogo", "🚦 Go / No-Go", !!p.gonogo && !!p.planning?.methode], ["conduite", "🌱 Conduite du changement", conduiteDe(p).populations.length > 0], ["benefices", "🎯 Bénéfices", beneficesDe(p).lignes.length > 0]];
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">📤 Rapport à partager</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <p style="margin-top:0">Un fichier <b>HTML en lecture seule</b> : il s'ouvre dans n'importe quel navigateur, sans l'appli. Idéal pour le sponsor ou l'équipe (pièce jointe, Teams, SharePoint).</p>
        <div class="field"><label>Contenu</label>${parties.map(([k, lib, ok]) => `<label class="type-row"><input type="checkbox" data-rp="${k}" ${ok ? "checked" : "disabled"}><span>${lib}${ok ? "" : ` <span class="muted">(vide)</span>`}</span></label>`).join("")}</div>
        <div class="aide">C'est une photo à la date d'aujourd'hui : refaites le rapport pour le mettre à jour. Les captures d'écran collées et les fichiers joints ne sont pas inclus.</div>
      </div>
      <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="rpOk">📤 Créer le rapport</button></div></div>`);
    $("#rpOk").onclick = async () => {
      const choix = new Set($$("#modal [data-rp]").filter(c => c.checked).map(c => c.dataset.rp)); const t = today(); const nums = p.planning ? numerosCopil(p.planning) : new Map();
      let css = ""; try { css = await (await fetch("style.css", { cache: "no-store" })).text(); } catch (e) { /* mise en forme minimale */ }
      const sec = (titre, html) => `<section class="rp-sec"><h2 class="rp-h">${titre}</h2>${html}</section>`;
      const tableau = (tete, L) => `<table class="rp-tab"><thead><tr>${tete.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${L.map(l => `<tr>${l.map(c => `<td>${c ?? ""}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
      const S2 = [];
      if (choix.has("fiche")) S2.push(sec("🪪 Le projet", vueIdentiteLecture(p)));
      if (choix.has("planning")) S2.push(sec("🗓️ Frise du projet", `<p class="rp-sous">Dates revues ; en pointillés, les dates initiales (référence du ${fmtDate(p.planning.referenceLe)}).</p><div class="hf-wrap hf-fit">${friseHorizontale(p, 1100, { periode: "projet", sprints: true, risques: true, autres: false, initial: true, reel: !!p.planning.avReel })}</div>${legendeFrise(true)}${tableauEcarts(p, p.planning)}`));
      if (choix.has("tendances")) S2.push(sec("📈 Tendances", vueTendances(p)));
      if (choix.has("risques")) S2.push(sec("🎯 Risques", vueCopil()));
      if (choix.has("problemes")) S2.push(sec("💥 Problèmes", vueProblemes()));
      if (choix.has("decisions")) S2.push(sec("⚖️ Décisions", tableau(["Date", "Décision", "Statut", "Décideur"], p.decisions.slice().sort((x, y) => (y.date || "").localeCompare(x.date || "")).map(d => [d.date ? fmtDate(d.date) : "—", `<b>${esc(d.titre)}</b>${d.description ? `<div class="muted">${esc(d.description)}</div>` : ""}`, `${STATUTS_DEC[d.statut]?.emoji || ""} ${STATUTS_DEC[d.statut]?.nom || ""}`, esc(d.decideur || "")]))));
      if (choix.has("actions")) S2.push(sec("✅ Actions ouvertes", tableau(["Action", "Origine", "Responsable", "Échéance"], actionsToutes(p).filter(x => !x.a.fait).sort((x, y) => (x.a.echeance || "9").localeCompare(y.a.echeance || "9")).map(x => [esc(x.a.texte), esc(x.lib || ""), esc(x.a.responsable || ""), x.a.echeance ? `<span class="${x.a.echeance < t ? "txt-danger" : ""}">${fmtDate(x.a.echeance)}</span>` : "—"]))));
      if (choix.has("livrables")) S2.push(sec("📚 Livrables", tableau(["Livrable", "Catégorie", "Statut", "Responsable", "Échéance"], (p.livrables || []).map(d => [`<b>${esc(d.titre)}</b>${d.version ? ` v${esc(d.version)}` : ""}`, CATS_DOC[d.cat] || "", (STATUTS_DOC[d.statut] || STATUTS_DOC.afaire)[0], esc(d.responsable || ""), d.echeance ? fmtDate(d.echeance) : "—"]))));
      if (choix.has("gonogo")) S2.push(sec("🚦 Go / No-Go", vueGoNoGo(p, p.planning)));
      if (choix.has("conduite")) S2.push(sec("🌱 Conduite du changement", carteImpactAdhesion(p) + `<div style="margin-top:12px">${syntheseConduite(p, true)}</div>`));
      if (choix.has("benefices")) S2.push(sec("🎯 Bénéfices", tableauBenefices(p, true)));
      const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(p.nom)} · rapport du ${fmtDate(t)}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet"><style>${css}
body{background:#f4f6f9;margin:0} .rp{max-width:1180px;margin:0 auto;padding:24px}
.rp-entete{display:flex;align-items:center;gap:14px;background:#1f4e79;color:#fff;border-radius:16px;padding:18px 22px;margin-bottom:18px}
.rp-entete h1{margin:0;font-size:1.5rem} .rp-entete small{opacity:.85}
.rp-sec{margin:0 0 22px} .rp-sous{margin:-4px 0 8px;font-size:.85rem;color:#6b7280} .rp-sec .hf-wrap{overflow:hidden} .rp-sec svg.hfrise{width:100%;max-width:100%;height:auto} .rp-h{font-size:1.15rem;color:#1f4e79;border-bottom:2px solid #1f4e79;padding-bottom:4px;margin:0 0 12px}
.rp-tab{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden} .rp-tab th,.rp-tab td{border-bottom:1px solid #e6e9ef;padding:8px 10px;text-align:left;vertical-align:top;font-size:.88rem} .rp-tab th{background:#eef2f7;color:#1f4e79}
.cp-tools,.cp-exit,button,.x-btn,.lock,.tab-toutes,[data-act=capture]{display:none!important} .link{color:inherit;text-decoration:none;pointer-events:none}
input,select,textarea{pointer-events:none;border:none!important;background:transparent!important;box-shadow:none!important;color:inherit} .clic,.hf-click,[data-act]{cursor:default}
.rp-pied{color:#667085;font-size:.8rem;text-align:center;margin-top:24px}
@media print{body{background:#fff}.rp-sec{break-inside:avoid-page}}</style></head>
<body><div class="rp"><div class="rp-entete"><span style="font-size:2rem">${esc(p.emoji)}</span><div><h1>${esc(p.nom)}${p.code ? ` · ${esc(p.code)}` : ""}</h1><small>Rapport du ${fmtDate(t)} · document en lecture seule, généré par Cockpit Projet</small></div></div>
${S2.join("\n")}
<div class="rp-pied">Photo du projet au ${fmtDate(t)}. Pour une version à jour, demandez un nouveau rapport au chef de projet.</div></div></body></html>`;
      telecharger(`Rapport - ${(p.code || p.nom).replace(/[\\/:*?"<>|]+/g, "-")} - ${t}.html`, html, "text/html;charset=utf-8");
      closeModal(); toast("📤 Rapport téléchargé : envoyez le fichier ou déposez-le sur Teams");
    };
  }
  function vueCopil() {
    const p = proj();
    const rs = p.risques
      .filter(r => ui.copilClos || !CLOS.has(r.statut))
      .sort((a, b) => crit(b) - crit(a) || b.p - a.p || numero(a) - numero(b));
    const NIV_TXT = { faible: "#2f6b45", modere: "#7a5c12", eleve: "#9a4f1c", critique: "#9b2f2a" };

    let cells = "";
    for (let pr = 3; pr >= 1; pr--) {
      cells += `<div class="cp-axis-y">${PROBA[pr][0]}</div>`;
      for (let g = 1; g <= 3; g++) {
        const inCell = rs.filter(r => r.p === pr && r.g === g);
        cells += `<div class="cp-cell cell ${niveau(pr * g)}">${inCell.map(r =>
          `<span class="cp-tag ${niveau(crit(r))}" data-act="open" data-id="${r.id}" title="${esc(r.titre)}">R${numero(r)}</span>`).join("")}</div>`;
      }
    }
    cells += `<div></div>` + [1, 2, 3].map(g => `<div class="cp-axis-x">${GRAV[g][0]}</div>`).join("");

    const carte = r => {
      const n = niveau(crit(r)); const fait = r.actions.filter(a => a.fait).length;
      return `<div class="cp-card" style="--n:var(--${n})" data-act="open" data-id="${r.id}">
        <span class="cp-badge ${n}" style="color:${NIV_TXT[n]}">R${numero(r)} · ${NIV_NOM[n]}</span>
        <div class="cp-body">
          <div class="cp-title">${esc(r.titre) || "<i>Sans titre</i>"}</div>
          <div class="cp-desc">${esc(r.description)}</div>
          ${ui.copilDetails ? `<div class="cp-meta">
            ${catTag(r.cat)} ${statutTag(r.statut)}
            ${r.responsable ? `<span>👤 ${esc(r.responsable)}</span>` : ""}
            <span>🛠️ ${fait}/${r.actions.length} action(s)</span>
            ${r.actions.filter(a => !a.fait).slice(0, 2).map(a => `<span class="cp-next">→ ${esc(a.texte)}${a.echeance ? " (" + fmtDate(a.echeance) + ")" : ""}</span>`).join("")}
          </div>` : ""}
        </div>
      </div>`;
    };

    return `
      <div class="toolbar cp-tools">
        <h2 style="margin:0">📸 Synthèse COPIL</h2>
        <span class="muted">Vue prête à capturer pour une présentation</span>
        <span class="spacer"></span>
        <label class="row" style="cursor:pointer"><input type="checkbox" id="copilDetails" ${ui.copilDetails ? "checked" : ""}> Afficher statut, propriétaire et actions</label>
        <label class="row" style="cursor:pointer"><input type="checkbox" id="copilClos" ${ui.copilClos ? "checked" : ""}> Inclure levés / acceptés</label>
        <button class="btn" data-act="capture">⛶ Mode capture</button>
      </div>
      <button class="btn ghost small cp-exit" data-act="quit-capture">✕ Quitter le mode capture (Échap)</button>
      ${rs.length === 0 ? `<div class="empty"><span class="big">📸</span>Aucun risque ouvert à présenter.</div>` : `
      <div class="copil">
        <div class="cp-head">
          <div class="project-emoji" style="width:44px;height:44px;font-size:1.5rem" data-mono="${esc(monoProjet(p))}">${esc(p.emoji)}</div>
          <div><div class="cp-proj">${esc(p.nom)} — Risques projet</div><div class="muted">Situation au ${fmtDate(today())} · ${rs.length} risque(s)${ui.copilClos ? "" : " ouvert(s)"}</div></div>
        </div>
        <div class="cp-grid">
          <div class="cp-left">
            <div class="cp-matrix">
              <div class="cp-label-y">Probabilité</div>
              <div class="cp-mx">${cells}</div>
              <div class="cp-label-x">Gravité</div>
            </div>
            <div class="cp-legend">
              <b>Criticité :</b>
              ${["critique", "eleve", "modere", "faible"].map(n => `<span><i style="background:var(--${n})"></i>${NIV_NOM[n]}</span>`).join("")}
            </div>
          </div>
          <div class="cp-list">${rs.map(carte).join("")}</div>
        </div>
      </div>`}`;
  }

  // ═══════════════ Vue : Actions
  function vueActions() {
    const p = proj();
    const all = p.risques.flatMap(r => r.actions.map(a => ({ a, r })));
    const t = today();
    const parEch = (x, y) => (x.a.echeance || "9999").localeCompare(y.a.echeance || "9999");
    const retard = all.filter(x => !x.a.fait && x.a.echeance && x.a.echeance < t).sort(parEch);
    const venir = all.filter(x => !x.a.fait && x.a.echeance && x.a.echeance >= t).sort(parEch);
    const sans = all.filter(x => !x.a.fait && !x.a.echeance);
    const faites = all.filter(x => x.a.fait);

    const row = ({ a, r }) => `
      <div class="act-row ${a.fait ? "done" : ""} ${!a.fait && a.echeance && a.echeance < t ? "late" : ""}" style="--c:${CAT[r.cat].couleur}">
        <button class="check ${a.fait ? "on" : ""}" data-act="toggle-action" data-id="${r.id}" data-aid="${a.id}" aria-label="Marquer comme faite">${a.fait ? "✓" : ""}</button>
        <div><div class="act-text"><b>${esc(a.texte) || "<i>Action sans libellé</i>"}</b></div><span class="link" data-act="open" data-id="${r.id}">R${numero(r)} · ${esc(r.titre)}</span></div>
        <span class="muted">${a.responsable ? "👤 " + esc(a.responsable) : ""}</span>
        <span class="pill" style="background:${a.echeance && a.echeance < t && !a.fait ? "#fecaca" : "#f3f4f6"}">${a.echeance ? "📅 " + fmtDate(a.echeance) : "📅 —"}</span>
        <div class="crit ${niveau(crit(r))}" style="width:30px;height:30px;font-size:.9rem;border-radius:9px">${crit(r)}</div>
      </div>`;
    const section = (titre, items, open = true) => items.length ? `<div class="act-section"><h3>${titre} <span class="pill" style="background:#eeecf7">${items.length}</span></h3>${open ? items.map(row).join("") : `<details><summary class="link">Afficher</summary>${items.map(row).join("")}</details>`}</div>` : "";

    const ouverts = p.risques.filter(r => !CLOS.has(r.statut));
    return `
      <div class="toolbar"><h2 style="margin:0">✅ Plan d'actions</h2><span class="spacer"></span></div>
      ${ouverts.length ? `<div class="panel" style="margin-bottom:20px">
        <div class="row">
          <b>⚡ Ajout rapide</b>
          <select id="qaRisk" class="btn ghost" style="max-width:320px">${ouverts.map(r => `<option value="${r.id}">R${numero(r)} · ${esc(r.titre).slice(0, 60)}</option>`).join("")}</select>
          <input id="qaText" class="search" style="min-width:200px" placeholder="Nouvelle action…">
          <input id="qaDate" type="date" class="btn ghost">
          <button class="btn green" data-act="quick-action">＋ Ajouter</button>
        </div></div>` : ""}
      ${all.length === 0 ? `<div class="empty"><span class="big">🛠️</span>Aucune action pour l'instant. Ouvre un risque pour lui associer des actions de traitement.</div>` : ""}
      ${section("⏰ En retard", retard)}
      ${section("📅 À venir", venir)}
      ${section("🗂️ Sans échéance", sans)}
      ${section("🏆 Terminées", faites, false)}`;
  }
