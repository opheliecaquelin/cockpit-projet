// Cockpit Projet · 10-modales-evenements.js : Modales (création de projet, personne, risque), import / export, effets, événements, glisser-déposer, démarrage.
// Les fichiers js/ se chargent dans l'ordre (voir index.html) et partagent leurs déclarations.
"use strict";

  // ═══════════════ Modale générique
  function openModal(html, onClose) {
    const back = $("#modalBack"); const m = $("#modal");
    m.innerHTML = html; back.hidden = false; try { if (estEss()) esSansEmojis(m); } catch (_) {}
    back._onClose = onClose;
  }
  function closeModal() {
    const back = $("#modalBack");
    if (back.hidden) return;
    back.hidden = true; $("#modal").innerHTML = "";
    const cb = back._onClose; back._onClose = null;
    if (cb) cb();
    render();
  }

  // ═══════════════ Modale : assistant de création de projet (3 étapes)
  function assistantProjet(depuis = "") {
    const d = { nom: "", code: "", description: "", enjeu: "", emoji: EMOJIS[0], couleur: COLORS[0], dateDebut: today(), dateFin: "", finFerme: false, budget: { montant: "", unite: "keur" }, options: { budget: false, charge: false } };
    const dp = { taille: "", approche: "", presta: false, methode: "", equipe: "", metiers: "", tailleChoisie: false };
    let src = null; const quoi = Object.fromEntries(REPRISES.map(([k]) => [k, true]));
    const choisirSource = id => {
      src = S.projets.find(x => x.id === id) || null; if (!src) return;
      const P = profilDe(src);
      Object.assign(d, { emoji: src.emoji || d.emoji, couleur: src.couleur || d.couleur, options: { budget: !!src.options?.budget, charge: !!src.options?.charge }, budget: { montant: "", unite: src.budget?.unite || "keur" } });
      Object.assign(dp, { taille: P.taille || "", approche: P.approche || "", presta: !!P.presta, methode: P.methode || src.planning?.methode || "", equipe: P.equipe || "", metiers: P.metiers || "", tailleChoisie: !!P.taille });
    };
    if (depuis) choisirSource(depuis);
    let etape = 1; let cree = null;
    const garder = () => $$("#modal [data-w]").forEach(el => {
      const k = el.dataset.w;
      if (k === "montant" || k === "unite") d.budget[k] = el.value; else d[k] = el.value;
    });
    const etapes = ["L'essentiel", "Dates et budget", "Profil", "Étapes", "Interlocuteurs"];
    const draw = () => {
      Object.assign(dp, { dateDebut: d.dateDebut, dateFin: d.dateFin, budget: d.options.budget ? d.budget : null });
      const corps = {
        1: `${S.projets.length ? `<div class="field depuis-projet"><label>Partir d'un projet existant (facultatif)</label>
              <select class="inp" id="wDepuis"><option value="">Non, un projet vierge</option>${S.projets.map(x => `<option value="${x.id}" ${src?.id === x.id ? "selected" : ""}>${esc(x.nom)}</option>`).join("")}</select>
              ${src ? `<div class="depuis-quoi"><span class="muted">À reprendre de « ${esc(src.nom)} » :</span>${REPRISES.map(([k, lib]) => `<label class="type-row"><input type="checkbox" data-quoi="${k}" ${quoi[k] ? "checked" : ""}><span>${lib}</span></label>`).join("")}
                <div class="aide">Le nom, les dates, le budget, les décisions, les comptes rendus et l'historique ne sont pas repris : le nouveau projet démarre au début du parcours. Les actions des risques reviennent à faire, sans échéance.</div></div>` : ""}</div>` : ""}
            <div class="two"><div class="field"><label>Nom du projet *</label><input type="text" data-w="nom" value="${esc(d.nom)}" placeholder="Ex : Refonte du portail client"></div>
              <div class="field"><label>Code projet</label><input type="text" data-w="code" value="${esc(d.code)}" placeholder="Facultatif"></div></div>
            <div class="field"><label>Description / contexte</label><textarea data-w="description" placeholder="De quoi s'agit-il ? Pour qui ?">${esc(d.description)}</textarea></div>
            <div class="field"><label>Enjeu</label><textarea data-w="enjeu" placeholder="Pourquoi ce projet existe">${esc(d.enjeu)}</textarea></div>
            <div class="field"><label>Emoji</label><div class="emoji-pick es-garde-emoji">${EMOJIS.map(e => `<button data-emoji="${e}" class="${e === d.emoji ? "on" : ""}">${e}</button>`).join("")}</div></div>
            <div class="field"><label>Couleur</label><div class="color-pick">${COLORS.map(c => `<button data-color="${c}" class="${c === d.couleur ? "on" : ""}" style="background:${c}" aria-label="Couleur ${c}"></button>`).join("")}</div></div>`,
        2: `<div class="two"><div class="field"><label>Date de début *</label><input type="date" data-w="dateDebut" value="${esc(d.dateDebut)}"></div>
              <div class="field"><label>Date de fin (facultative)</label><input type="date" data-w="dateFin" value="${esc(d.dateFin)}"></div></div>
            <div class="seg2" role="group" aria-label="Nature de la date de fin"><button class="${!d.finFerme ? "on" : ""}" data-ferme="0">Date estimée</button><button class="${d.finFerme ? "on" : ""}" data-ferme="1">Date ferme (engagement)</button></div>
            <label class="type-row"><input type="checkbox" data-opt="budget" ${d.options.budget ? "checked" : ""}><span>💶 Suivre le budget de ce projet</span></label>
            ${d.options.budget ? `<div class="field"><label>Budget</label><div class="row" style="flex-wrap:nowrap"><input class="inp" type="number" min="0" step="any" data-w="montant" value="${esc(d.budget.montant)}" placeholder="Montant (facultatif)" style="flex:1">
              <select class="inp" data-w="unite">${Object.entries(UNITES).map(([k, v]) => `<option value="${k}" ${k === d.budget.unite ? "selected" : ""}>${v}</option>`).join("")}</select></div></div>` : ""}
            <label class="type-row"><input type="checkbox" data-opt="charge" ${d.options.charge ? "checked" : ""}><span>📊 Suivre la charge des parties prenantes</span></label>
            <div class="aide">Tout reste modifiable ensuite dans la fiche d'identité.</div>`,
        3: `<p class="muted" style="margin-top:0">Le profil adapte le process : étapes, gouvernance, livrables, Go / No-Go et risques suggérés. Il reste modifiable dans la fiche d'identité.</p>${formProfil(dp)}`,
        4: cree ? wizEtapes(cree) : "",
        5: cree ? `<p class="muted" style="margin:0">Ajoute maintenant les personnes impliquées (tu peux aussi le faire plus tard).</p>${blocInterlocuteurs(cree)}` : "",
      }[etape];
      openModal(`
        <div class="modal-head" style="--c:${d.couleur}">
          <div class="row"><h2 style="margin:0">🚀 Nouveau projet</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div>
          <div class="wizard-steps">${etapes.map((e, i) => `<span class="${i + 1 === etape ? "on" : i + 1 < etape ? "done" : ""}"><i>${i + 1 < etape ? "✓" : `${i + 1}.`}</i><b>${e}</b></span>`).join("")}</div>
        </div>
        <div class="modal-body">${corps}</div>
        <div class="modal-foot">
          <div>${etape === 2 || etape === 3 || etape === 5 ? `<button class="btn ghost" id="wPrev">← Retour</button>` : ""}</div>
          <div class="row">${etape < 4 ? `<button class="btn ghost" data-act="close-modal">Annuler</button>` : ""}
            <button class="btn" id="wNext">${etape <= 2 || etape === 4 ? "Suivant →" : etape === 3 ? "Créer le projet →" : "Terminer"}</button></div>
        </div>`, () => { modalRedraw = null; });
      const m = $("#modal");
      $("#wDepuis", m)?.addEventListener("change", e => { garder(); if (e.target.value) choisirSource(e.target.value); else src = null; draw(); });
      $$("[data-quoi]", m).forEach(c => c.onchange = () => { quoi[c.dataset.quoi] = c.checked; });
      $$("[data-emoji]", m).forEach(b => b.onclick = () => { garder(); d.emoji = b.dataset.emoji; draw(); });
      $$("[data-color]", m).forEach(b => b.onclick = () => { garder(); d.couleur = b.dataset.color; draw(); });
      $$("[data-ferme]", m).forEach(b => b.onclick = () => { garder(); d.finFerme = b.dataset.ferme === "1"; draw(); });
      $$("[data-opt]", m).forEach(c => c.onchange = () => { garder(); d.options[c.dataset.opt] = c.checked; draw(); });
      if (etape === 3) brancherFormProfil(m, dp, draw);
      if (etape === 4 && cree) {
        const E = etapesDe(cree);
        $$("[data-wet]", m).forEach(c => c.onchange = () => { const id = c.dataset.wet; E.actives = ETAPES.map(x => x.id).filter(x => x === id ? c.checked : E.actives.includes(x)); if (!c.checked) E.dates = Object.fromEntries(Object.entries(E.dates).filter(([k]) => k !== id)); save(); draw(); });
        $$("[data-wetd]", m).forEach(c => c.onchange = () => { const id = c.dataset.wetd; E.dates[id] = { ...(E.dates[id] || {}), [c.dataset.k]: c.value }; save(); });
        $("#wRepartir", m)?.addEventListener("click", () => { repartirDatesEtapes(cree); save(); draw(); });
        $("#wEffacer", m)?.addEventListener("click", () => { E.dates = {}; save(); draw(); });
      }
      $("#wPrev")?.addEventListener("click", () => { garder(); etape -= 1; draw(); });
      $("#wNext").onclick = () => {
        garder();
        if (etape === 1) {
          if (!d.nom.trim()) { $("[data-w=nom]", m).focus(); toast("✋ Donne un nom au projet"); return; }
          etape = 2; draw();
        } else if (etape === 2) {
          if (!d.dateDebut) { $("[data-w=dateDebut]", m).focus(); toast("✋ Indique la date de début"); return; }
          if (d.dateFin && d.dateFin < d.dateDebut) { toast("✋ La date de fin doit être après le début"); return; }
          etape = 3; draw();
        } else if (etape === 3) {
          const { approche, presta, methode, equipe, metiers } = dp;
          cree = creerProjet({ ...d, nom: d.nom.trim(), code: d.code.trim(), profil: { taille: tailleRetenue(dp), approche, presta: approche === "make" && presta, methode, equipe, metiers, aCompleter: false } });
          appliquerProfilCreation(cree);
          if (src) reprendreDepuis(cree, src, quoi);
          save();
          ui.ecran = "projet"; ui.module = "cockpit";
          etape = 4; modalRedraw = draw; draw(); render();
          toast(src ? `🎉 Projet créé à partir de « ${src.nom} »` : "🎉 Projet créé");
        } else if (etape === 4) {
          const E = etapesDe(cree);
          if (!E.actives.length) { toast("✋ Garde au moins une étape"); return; }
          if (Object.values(E.dates).some(x => x.debut && x.fin && x.fin < x.debut)) { toast("✋ Une étape finit avant d'avoir commencé"); return; }
          etape = 5; draw(); render();
        } else { closeModal(); }
      };
      if (etape === 1) setTimeout(() => $("[data-w=nom]")?.focus(), 30);
    };
    draw();
  }

  // ─── Assistant, étape 4 : les étapes du projet (définition, ce qu'il faut pour en sortir, dates)
  const POIDS_ETAPE = { opportunite: 1, besoins: 2, cadrage: 2, contrat: 3, conception: 3, realisation: 8, recette: 3, recettemep: 3, deploiement: 2, accompagnement: 2, cloture: 1 };
  function repartirDatesEtapes(p) {
    const A = etapesActives(p); if (!p.dateDebut || !p.dateFin || !A.length) return;
    const tot = A.reduce((n, e) => n + (POIDS_ETAPE[e.id] || 2), 0); const jours = diffJ(p.dateDebut, p.dateFin) + 1; const E = etapesDe(p);
    let cur = p.dateDebut, cumul = 0;
    A.forEach((e, i) => { cumul += POIDS_ETAPE[e.id] || 2; const fin = i === A.length - 1 ? p.dateFin : addJ(p.dateDebut, Math.max(0, Math.round(jours * cumul / tot) - 1)); E.dates[e.id] = { debut: cur, fin: fin < cur ? cur : fin }; cur = addJ(E.dates[e.id].fin, 1); });
  }
  function wizEtapes(p) {
    const E = etapesDe(p);
    const ligne = e => {
      const on = E.actives.includes(e.id); const s = E.dates[e.id] || {};
      const crit = e.criteres.filter(c => !c[2] || c[2](p)).map(c => c[0]);
      return `<div class="wiz-et ${on ? "" : "off"}">
        <label class="wiz-et-tete"><input type="checkbox" data-wet="${e.id}" ${on ? "checked" : ""}><b>${e.emoji} ${esc(e.nom)}</b>${on ? "" : `<span class="pill soft">facultative</span>`}</label>
        <div class="wiz-et-desc">${esc(e.desc)}${on && crit.length ? `<div class="wiz-et-crit"><span>Pour en sortir :</span> ${crit.map(esc).join(" · ")}</div>` : ""}</div>
        ${on ? `<div class="wiz-et-dates"><input type="date" class="inp" data-wetd="${e.id}" data-k="debut" value="${esc(s.debut || "")}" aria-label="Début de ${esc(e.nom)}"><span class="muted">→</span><input type="date" class="inp" data-wetd="${e.id}" data-k="fin" value="${esc(s.fin || "")}" aria-label="Fin de ${esc(e.nom)}"></div>` : ""}
      </div>`;
    };
    const aDates = Object.keys(E.dates).length;
    return `<p class="muted" style="margin-top:0">Le projet est créé ✅. Voici les étapes qu'il va traverser, choisies d'après son profil. Coche ou décoche selon ton projet. Les dates sont facultatives : sans elles, l'appli prendra celles du planning quand tu le généreras.</p>
      <div class="row" style="gap:8px;margin-bottom:10px">${p.dateFin ? `<button class="btn ghost small" id="wRepartir">📅 Répartir les dates entre le ${fmtJM(p.dateDebut)} et le ${fmtJM(p.dateFin)}</button>` : `<span class="muted" style="font-size:.84rem">Sans date de fin, saisis les dates à la main ou laisse le planning les proposer.</span>`}${aDates ? `<button class="btn light small" id="wEffacer">Effacer les dates</button>` : ""}</div>
      ${ETAPES.filter(e => !e.petit || estPetit(p) || E.actives.includes(e.id)).map(ligne).join("")}
      <div class="aide">Tout reste modifiable ensuite dans la fiche d'identité (Navigation et étapes du projet).</div>`;
  }

  // ═══════════════ Modale : personne de l'annuaire
  // retour : fonction appelée après enregistrement / annulation (sinon simple fermeture)
  function ouvrirPersonne(id, { retour, apresCreation, focusAbs } = {}) {
    const x = id ? personne(id) : null;
    let abs = (x?.absences || []).map(a => ({ ...a }));
    const fermer = () => retour ? retour() : closeModal();
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">${x ? "👤 Modifier la personne" : "👤 Nouvelle personne"}</h2><span class="spacer"></span><button class="btn light icon" id="peX" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="field"><label>Prénom et nom *</label><input type="text" id="peNom" value="${esc(x?.nom || "")}" placeholder="Ex : Camille Martin"></div>
        <div class="two">
          <div class="field"><label>Fonction</label><input type="text" id="peFonction" value="${esc(x?.fonction || "")}" placeholder="Ex : Responsable SI"></div>
          <div class="field"><label>Entité / service</label><input type="text" id="peEntite" value="${esc(x?.entite || "")}" placeholder="Ex : DSI, Qualité, prestataire…"></div>
        </div>
        <div class="two">
          <div class="field"><label>E-mail</label><input type="text" id="peEmail" value="${esc(x?.email || "")}" placeholder="prenom.nom@entreprise.com"></div>
          <div class="field"><label>Téléphone</label><input type="text" id="peTel" value="${esc(x?.tel || "")}"></div>
        </div>
        <div class="two">
          <div class="field"><label>Disponibilité (jours par mois)</label><input type="text" id="peCap" value="${esc(x?.capacite ?? "")}" placeholder="18" inputmode="decimal"></div>
          <div></div>
        </div>
        <div class="field pe-abs"><label>Absences prévues</label>
          <div id="peAbs"></div>
          <button type="button" class="btn ghost small" id="peAbsAjout">＋ Ajouter une absence</button>
          <div class="aide">Congés, formation, temps partiel ponctuel… La charge en tient compte : la disponibilité du mois baisse au prorata des jours ouvrés d'absence.</div></div>
        <div class="aide">Cette fiche est partagée par tous tes projets : une modification ici s'applique partout.</div>
      </div>
      <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" id="peCancel">Annuler</button><button class="btn" id="peOk">${x ? "Enregistrer" : "Ajouter"}</button></div></div>`);
    $("#peX").onclick = fermer; $("#peCancel").onclick = fermer;
    const lireAbs = () => $$("#peAbs .pe-abs-ligne").forEach((l, k) => { abs[k].debut = l.querySelector("[data-ab=debut]").value; abs[k].fin = l.querySelector("[data-ab=fin]").value; abs[k].motif = l.querySelector("[data-ab=motif]").value.trim(); });
    const drawAbs = () => {
      abs.sort((a, b) => (a.debut || "9").localeCompare(b.debut || "9"));
      $("#peAbs").innerHTML = abs.length ? abs.map((a, k) => `<div class="pe-abs-ligne"><label>Du <input type="date" class="inp" data-ab="debut" value="${esc(a.debut || "")}"></label><label>au <input type="date" class="inp" data-ab="fin" value="${esc(a.fin || "")}"></label><input class="inp" data-ab="motif" value="${esc(a.motif || "")}" placeholder="Motif (congés, formation…)"><button type="button" class="x-btn" data-abx="${k}" title="Retirer cette absence">✕</button></div>`).join("") : `<p class="muted" style="margin:4px 0">Aucune absence prévue.</p>`;
      $$("#peAbs [data-abx]").forEach(b => b.onclick = () => { lireAbs(); abs.splice(+b.dataset.abx, 1); drawAbs(); });
      $$("#peAbs [data-ab=debut]").forEach((inp, k) => inp.onchange = () => { const f = $$("#peAbs [data-ab=fin]")[k]; if (!f.value || f.value < inp.value) f.value = inp.value; });
    };
    drawAbs();
    $("#peAbsAjout").onclick = () => { lireAbs(); abs.push({ id: uid(), debut: today(), fin: today(), motif: "" }); drawAbs(); $$("#peAbs [data-ab=debut]").pop()?.focus(); };
    if (focusAbs) setTimeout(() => $(".pe-abs")?.scrollIntoView({ block: "center" }), 60);
    $("#peOk").onclick = () => {
      const nom = $("#peNom").value.trim();
      if (!nom) { $("#peNom").focus(); toast("✋ Indique le nom de la personne"); return; }
      const v = { nom, fonction: $("#peFonction").value.trim(), entite: $("#peEntite").value.trim(), email: $("#peEmail").value.trim(), tel: $("#peTel").value.trim(), capacite: $("#peCap").value.trim() === "" ? "" : String(num($("#peCap").value)) };
      lireAbs(); v.absences = abs.filter(a => a.debut).map(a => ({ id: a.id || uid(), debut: a.debut, fin: a.fin && a.fin >= a.debut ? a.fin : a.debut, motif: a.motif || "" }));
      if (x) { Object.assign(x, v); toast("✅ Fiche mise à jour"); }
      else { const n = { id: uid(), ...v }; S.annuaire.push(n); apresCreation?.(n); toast(`👤 ${nom} ajouté(e) à l'annuaire`); }
      save(); fermer();
    };
    if (!focusAbs) setTimeout(() => $("#peNom")?.focus(), 30);
  }

  // Après une modification d'interlocuteurs : redessine la page et, si besoin, l'assistant
  function rafraichir() { if (modalRedraw && !$("#modalBack").hidden) modalRedraw(); render(); }

  // ═══════════════ Modale : risque (instance)
  function ouvrirRisque(id) {
    const r = findRisk(id); if (!r) return;
    const draw = () => {
      const c = CAT[r.cat]; const ref = r.refId ? REF[r.refId] : null; const cv = crit(r);
      openModal(`
        <div class="modal-head" style="--c:${c.couleur}">
          <div class="row" style="margin-bottom:10px">
            <span class="pill" style="background:rgba(255,255,255,.25)">R${numero(r)}</span>
            <select class="head-select" id="rCat">${CATS.map(x => `<option value="${x.id}" ${x.id === r.cat ? "selected" : ""}>${x.emoji} ${esc(x.nom)}</option>`).join("")}</select>
            <span class="spacer"></span>
            <button class="btn light icon" id="rClose" aria-label="Fermer">✕</button>
          </div>
          <input class="title-input" id="rTitre" value="${esc(r.titre)}" placeholder="Intitulé du risque">
        </div>
        <div class="modal-body">
          ${exemple("risque")}
          <div id="rRedac">${blocRedaction(r, [])}</div>
          <div class="two">
            <div class="field"><label>📝 Description / cause</label><textarea id="rDesc" data-capt="${r.id}">${esc(r.description)}</textarea></div>
            <div class="field"><label>💥 Impact (conséquences si le risque survient)</label><textarea id="rImpact" data-capt="${r.id}">${esc(r.impact)}</textarea></div>
          </div>
          <div class="eval">
            <div class="eval-rows">
              <div class="eval-row">
                <div class="eval-lbl">🎲 Probabilité</div>
                <div class="seg">${[1, 2, 3].map(v => `<button class="${r.p === v ? "on" : ""}" data-p="${v}"><span class="d">${PROBA[v][1]}</span>${PROBA[v][0]}</button>`).join("")}</div>
              </div>
              <div class="eval-row">
                <div class="eval-lbl">⚡ Gravité</div>
                <div class="seg">${[1, 2, 3].map(v => `<button class="${r.g === v ? "on" : ""}" data-g="${v}"><span class="d">${GRAV[v][1]}</span>${GRAV[v][0]}</button>`).join("")}</div>
              </div>
            </div>
            <div class="eval-res">
              <div class="eval-lbl">🌡️ Criticité</div>
              <div class="eval-score">
                <div class="crit ${niveau(cv)} ${r.critForce ? "forced" : ""}">${cv}</div>
                <div>
                  <div class="eval-niv">${NIV_NOM[niveau(cv)]} ${tendance(r)}</div>
                  <div class="muted">${r.critForce ? "valeur forcée" : `P${r.p} × G${r.g}`}</div>
                </div>
              </div>
              <label class="eval-force"><input type="checkbox" id="rForce" ${r.critForce ? "checked" : ""}> Forcer la criticité
                ${r.critForce ? `<select id="rCritVal">${[1, 2, 3, 4, 6, 9].map(v => `<option ${v === r.critForce ? "selected" : ""}>${v}</option>`).join("")}</select>` : ""}</label>
            </div>
          </div>
          <div class="avere ${estProbleme(r) ? "on" : ""}">
            <label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" id="rAvere" ${estProbleme(r) ? "checked" : ""}><b>💥 Risque avéré : c'est devenu un problème</b></label>
            ${estProbleme(r) ? `<div class="row" style="gap:14px;margin-top:8px;flex-wrap:wrap"><span class="muted" style="font-size:.85rem">Avéré le <input type="date" class="inp mini-sel" id="rAvereLe" value="${esc(r.avereLe || "")}"></span>
              <label class="row" style="gap:6px;cursor:pointer;font-size:.88rem"><input type="checkbox" id="rResolu" ${r.resoluLe ? "checked" : ""}> ✅ Problème résolu${r.resoluLe ? ` le <input type="date" class="inp mini-sel" id="rResoluLe" value="${esc(r.resoluLe)}">` : ""}</label></div>
              <div class="aide">Il n'apparaît plus dans la matrice ni dans le registre des risques, mais dans <b>Risques › ⚠️ Problèmes</b>. Ses actions deviennent le plan de résolution.</div>`
              : `<div class="aide">Cochez quand le risque se produit : il passe en problème, avec ses actions.</div>`}
          </div>
          ${estProbleme(r) ? "" : `<div class="field"><label>🚦 Statut</label><div class="statuts">${STATUTS.filter(s => s.id !== "survenu").map(s => `<button class="statut-btn ${r.statut === s.id ? "on" : ""}" style="--sc:${s.c}" data-statut="${s.id}">${s.emoji} ${s.nom}</button>`).join("")}</div></div>`}
          <div class="two">
            <div class="field"><label>👤 Propriétaire du risque</label><input type="text" id="rResp" list="dlPersonnes" value="${esc(r.responsable)}" placeholder="Qui suit ce risque ?"></div>
            <div class="field"><label>📅 Prochaine revue</label><input type="date" id="rRevue" value="${esc(r.revue)}"></div>
          </div>
          <div class="field">
            <label>🛠️ Actions de traitement (${r.actions.filter(a => a.fait).length}/${r.actions.length})</label>
            ${r.actions.length ? `<div class="progress" style="margin-bottom:10px"><div style="width:${progression(r) * 100}%"></div></div>` : ""}
            <div id="actList">${r.actions.map(a => `
              <div class="act-edit" data-aid="${a.id}">
                <button class="check ${a.fait ? "on" : ""}" data-x="fait">${a.fait ? "✓" : ""}</button>
                <input data-x="texte" value="${esc(a.texte)}" placeholder="Action…" style="${a.fait ? "text-decoration:line-through;color:#9ca3af" : ""}">
                <input class="opt" data-x="responsable" list="dlPersonnes" value="${esc(a.responsable)}" placeholder="👤 Qui ?">
                <input class="opt" data-x="echeance" type="date" value="${esc(a.echeance)}">
                <button class="x-btn" data-x="del" title="Supprimer">✕</button>
              </div>`).join("")}</div>
            <div id="rRedacAct">${blocRedaction(null, r.actions)}</div>
            <button class="btn small green" id="addAct">＋ Ajouter une action</button>
            ${ref && ref.actions.length ? `<div class="suggest"><span class="muted" style="font-size:.8rem;font-weight:700">💡 Suggestions :</span>${ref.actions.filter(s => !r.actions.some(a => a.texte === s)).map(s => `<button data-sugg="${esc(s)}">＋ ${esc(s)}</button>`).join("")}</div>` : ""}
          </div>
          <div class="field"><label>🗒️ Notes / journal</label><textarea id="rNotes" data-capt="${r.id}" placeholder="Décisions, contexte, historique…">${esc(r.notes)}</textarea>${zoneCaptures(r)}</div>
          <div class="muted" style="font-size:.8rem">
            ${ref ? `📚 Instance issue du catalogue : « ${esc(ref.titre)} » (modifier ici ne change pas le catalogue)` : "✍️ Risque personnalisé"}
            · ajouté le ${fmtDate(r.creeLe)} · criticité initiale ${r.initial.c}
            ${(r.historique || []).length > 1 ? `<br>📈 Historique : ${r.historique.map(h => `${fmtDate(h.date)} → ${h.p * h.g}`).join(" · ")}` : ""}
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn danger" id="rDel">🗑️ Retirer du projet</button>
          <button class="btn" id="rOk">✔ Terminé</button>
        </div>`);

      const m = $("#modal");
      const bindText = (sel, key) => { const el = $(sel, m); el.oninput = () => { r[key] = el.value; save(); }; };
      bindText("#rTitre", "titre"); bindText("#rDesc", "description"); bindText("#rImpact", "impact");
      bindText("#rResp", "responsable"); bindText("#rNotes", "notes");
      const majRedac = () => { const z = $("#rRedac", m), y = $("#rRedacAct", m); if (z) z.innerHTML = blocRedaction(r, []); if (y) y.innerHTML = blocRedaction(null, r.actions); };
      [".modal-head", ".modal-body"].forEach(z => { $(z, m).addEventListener("input", majRedac); $(z, m).addEventListener("change", majRedac); });
      $("#rRedac", m).onclick = e => { const b = e.target.closest("[data-redac]"); if (!b) return; r.titre = b.dataset.redac === "titre" ? b.dataset.v : reformulerSi(r.titre); save(); redraw(); const ti = $("#rTitre"); if (ti) { ti.focus(); ti.setSelectionRange(ti.value.length, ti.value.length); } };
      $("#rRevue").onchange = e => { r.revue = e.target.value; save(); };
      $("#rCat").onchange = e => { r.cat = e.target.value; save(); redraw(); };
      $$("[data-p]", m).forEach(b => b.onclick = () => { setPG(r, +b.dataset.p, r.g); redraw(); });
      $$("[data-g]", m).forEach(b => b.onclick = () => { setPG(r, r.p, +b.dataset.g); redraw(); });
      $("#rForce").onchange = e => { r.critForce = e.target.checked ? r.p * r.g : null; save(); redraw(); };
      $("#rAvere").onchange = e => {
        if (e.target.checked) { r.statutAvant = r.statut; r.statut = "survenu"; r.avereLe = r.avereLe || today(); delete r.resoluLe; toast("💥 Risque avéré : il passe dans Risques › Problèmes"); }
        else { r.statut = r.statutAvant && r.statutAvant !== "survenu" ? r.statutAvant : "traitement"; delete r.avereLe; delete r.resoluLe; toast("↩︎ Redevenu un risque"); }
        save(); redraw();
      };
      $("#rAvereLe")?.addEventListener("change", e => { r.avereLe = e.target.value; save(); });
      $("#rResolu")?.addEventListener("change", e => { if (e.target.checked) { r.resoluLe = today(); toast("✅ Problème résolu"); } else delete r.resoluLe; save(); redraw(); });
      $("#rResoluLe")?.addEventListener("change", e => { r.resoluLe = e.target.value || today(); save(); });
      $("#rCritVal")?.addEventListener("change", e => { r.critForce = +e.target.value; save(); redraw(); });
      $$("[data-statut]", m).forEach(b => b.onclick = () => {
        const prev = r.statut; r.statut = b.dataset.statut; save();
        if (r.statut === "leve" && prev !== "leve") { toast("✅ Risque levé"); }
        redraw();
      });
      $$(".act-edit", m).forEach(row => {
        const a = r.actions.find(x => x.id === row.dataset.aid);
        $$("[data-x]", row).forEach(el => {
          const x = el.dataset.x;
          if (x === "fait") el.onclick = () => { a.fait = !a.fait; save(); if (a.fait) toast("💪 Action réalisée"); redraw(); };
          else if (x === "del") el.onclick = () => { r.actions = r.actions.filter(y => y.id !== a.id); save(); redraw(); };
          else el.oninput = () => { a[x] = el.value; save(); };
        });
      });
      const addAction = (texte = "") => {
        r.actions.push({ id: uid(), texte, responsable: "", echeance: "", fait: false, creeLe: today() });
        if (r.statut === "identifie") r.statut = "traitement";
        save(); redraw();
        if (!texte) { const ins = $$(".act-edit input[data-x=texte]", $("#modal")); ins[ins.length - 1]?.focus(); }
      };
      $("#addAct").onclick = () => addAction();
      $$("[data-sugg]", m).forEach(b => b.onclick = () => addAction(b.dataset.sugg));
      $("#rClose").onclick = closeModal; $("#rOk").onclick = closeModal;
      $("#rDel").onclick = () => { if (supprimerRisque(r.id) !== false) closeModal(); };
    };
    const redraw = () => { const sc = $("#modal").scrollTop; draw(); $("#modal").scrollTop = sc; };
    draw();
    if (!r.titre) setTimeout(() => $("#rTitre")?.focus(), 30);
  }

  // ═══════════════ Import / export
  function telecharger(nom, contenu, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([contenu], { type }));
    a.download = nom; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function exporter() {
    telecharger(`cockpit-projet-${today()}.json`, JSON.stringify(S, null, 2), "application/json");
    toast("💾 Sauvegarde exportée");
  }
  function exporterCSV() {
    const p = proj();
    const cols = ["N°", "Catégorie", "Risque", "Description", "Impact", "Probabilité", "Gravité", "Criticité", "Niveau", "Statut", "Propriétaire", "Prochaine revue", "Actions faites", "Actions totales", "Actions"];
    const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lignes = p.risques.map(r => [numero(r), CAT[r.cat].nom, r.titre, r.description, r.impact, r.p, r.g, crit(r), NIV_NOM[niveau(crit(r))], STATUT[r.statut].nom, r.responsable, r.revue,
      r.actions.filter(a => a.fait).length, r.actions.length, r.actions.map(a => `${a.fait ? "[x]" : "[ ]"} ${a.texte}${a.echeance ? " (" + a.echeance + ")" : ""}`).join(" | ")].map(q).join(";"));
    telecharger(`registre-${p.nom.replace(/[^\w-]+/g, "_")}-${today()}.csv`, "﻿" + [cols.map(q).join(";"), ...lignes].join("\n"), "text/csv;charset=utf-8");
    toast("📊 Registre exporté en CSV");
  }
  $("#importFile").addEventListener("change", e => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const data = JSON.parse(rd.result);
        if (data?.type === "projet" || ui.importAjout) { ui.importAjout = false; const n = importerDonnees(data); save(); closeModal(); ui.ecran = "projet"; render(); toast(`📥 ${n} projet(s) ajouté(s)`); e.target.value = ""; return; }
        if (!data || !Array.isArray(data.projets)) throw new Error("format");
        if (S.projets.length && !confirm(`Remplacer tes ${S.projets.length} projet(s) actuel(s) par les ${data.projets.length} projet(s) du fichier ?`)) return;
        S = normaliser({ projets: data.projets, actif: data.actif, annuaire: data.annuaire, calendrier: data.calendrier, theme: data.theme, tuiles: data.tuiles, modeles: data.modeles, tplPerso: data.tplPerso }); etatCourant = JSON.stringify(S); etatAvant = null; aAnnuler = null; pileAnnul = []; pileRetablir = []; if (!proj()) S.actif = S.projets[0]?.id || null; save(); closeModal(); render();
        toast("📂 Sauvegarde importée");
      } catch (err) { toast("❌ Fichier invalide"); }
      e.target.value = "";
    };
    rd.readAsText(f);
  });

  // ═══════════════ Effets
  function toast(msg) {
    // une suppression annoncée par « 🗑️ » devient annulable
    if (!DEMO_MODE && /^🗑️/.test(msg) && !/corbeille|capture|template/i.test(msg)) {
      if (!aAnnuler || aAnnuler.vu || Date.now() - aAnnuler.le > 3000) aAnnuler = etatAvant ? { etat: etatAvant, le: Date.now() } : null;
      if (aAnnuler) { proposerAnnulation(msg); return; }
    }
    const t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
    $("#toasts").appendChild(t); setTimeout(() => t.remove(), 2600);
  }
  function confetti() {
    const cols = ["#7466c4", "#c27a9b", "#d4925f", "#d9bd5f", "#5f9e76", "#5a9fc9"];
    for (let i = 0; i < 90; i++) {
      const d = document.createElement("div"); d.className = "confetti";
      d.style.left = Math.random() * 100 + "vw";
      d.style.background = cols[i % cols.length];
      d.style.animationDuration = 1.8 + Math.random() * 1.8 + "s";
      d.style.animationDelay = Math.random() * .4 + "s";
      d.style.borderRadius = Math.random() > .5 ? "50%" : "2px";
      document.body.appendChild(d); setTimeout(() => d.remove(), 4200);
    }
  }

  // ═══════════════ Événements (délégation)
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    const { act, id } = el.dataset;
    switch (act) {
      case "kpi": ui.surligne = id; ui.vue = "matrice"; render(); window.scrollTo(0, 0); break;
      case "clear-hl": ui.surligne = null; render(); break;
      case "vue": case "vue-risques":
        ui.surligne = null; ui.vue = id; ui.ecran = "projet"; ui.module = "risques";
        try { localStorage.setItem(KEY + "-vue", id); localStorage.setItem(KEY + "-module", "risques"); } catch (_) {}
        render(); window.scrollTo(0, 0); break;
      case "new-projet": assistantProjet(); break;
      case "edit-projet": allerA("projet", "identite"); break;
      case "portefeuille": allerA("portefeuille"); break;
      case "annuaire": allerA("annuaire"); break;
      case "module": allerA("projet", id); break;
      case "ouvrir-projet": S.actif = id; save(); allerA("projet", "cockpit"); break;
      case "set-emoji": proj().emoji = id; save(); render(); break;
      case "set-couleur": proj().couleur = id; save(); render(); break;
      case "fin-ferme": proj().finFerme = id === "1"; save(); render(); break;
      case "ajout-int": {
        const root = el.closest("#modal") || $("#main");
        const pid = $("#intPers", root)?.value;
        if (!pid) { toast("✋ Choisis une personne dans la liste"); return; }
        proj().interlocuteurs.push({ id: uid(), personneId: pid, role: $("#intRole", root).value, copil: false });
        save(); rafraichir(); break;
      }
      case "retirer-int": { const p = proj(); p.interlocuteurs = p.interlocuteurs.filter(i => i.id !== id); save(); rafraichir(); break; }
      case "nouvelle-personne-int": {
        const p = proj();
        ouvrirPersonne(null, { retour: modalRedraw ? rafraichir : null, apresCreation: n => p.interlocuteurs.push({ id: uid(), personneId: n.id, role: "Équipe projet", copil: false }) });
        break;
      }
      case "edit-personne": ouvrirPersonne(id, { retour: modalRedraw ? rafraichir : null }); break;
      case "nouvelle-personne": ouvrirPersonne(null); break;
      case "suppr-personne": {
        const x = personne(id); const nb = S.projets.filter(p => p.interlocuteurs.some(i => i.personneId === id)).length;
        if (!confirm(`Supprimer ${x.nom} de l'annuaire ?${nb ? ` Cette personne sera aussi retirée de ${nb} projet(s).` : ""}`)) return;
        S.annuaire = S.annuaire.filter(y => y.id !== id);
        S.projets.forEach(p => { p.interlocuteurs = p.interlocuteurs.filter(i => i.personneId !== id); });
        save(); render(); toast("🗑️ Personne supprimée"); break;
      }
      case "ajout-lien": proj().liens.push({ id: uid(), libelle: "", url: "" }); save(); render(); break;
      case "suppr-lien": { const p = proj(); p.liens = p.liens.filter(l => l.id !== id); save(); render(); break; }
      case "export": exporter(); break;
      case "import": $("#importFile").click(); break;
      case "stockage": ouvrirStockage(); break;
      case "capture": { document.body.classList.add("capture"); render(); window.scrollTo(0, 0); montrerSortieCapture(); } toast("📸 Mode capture : fais ta capture d'écran, puis Échap pour revenir"); break;
      case "quit-capture": quitterCapture(); break;
      case "close-modal": closeModal(); break;
      case "fs-create": creerFichier(); break;
      case "fs-dossier": choisirDossier(); break;
      case "fs-serveur": (async () => {
        if (S.projets.length && fichier.dir && !fichier.dir.serveur && !confirm("Utiliser le dossier de l'appli à la place du dossier actuel ? Les projets de ce dossier-là y seront affichés (ceux affichés maintenant y seront rangés s'il est vide).")) return;
        if (await brancherServeur(true)) { closeModal(); render(); toast(`🖥️ Données dans le dossier de l'appli « ${fichier.dir.name} »`); }
        else toast("❌ Le petit serveur ne répond pas : lance l'appli avec « Lancer Cockpit Projet »");
      })(); break;
      case "fs-ajout-projet": ajouterFichiersProjet(); break;
      case "fs-export-projet": if (proj()) exporterProjet(proj()); break;
      case "fs-open": ouvrirFichier(); break;
      case "fs-reconnect": reconnecterFichier(); break;

      case "csv": exporterCSV(); break;
      case "cat":
        ui.cat = id;
        $$("#catChips .chip").forEach(b => b.classList.toggle("on", b.dataset.id === id));
        renderCatList(); break;
      case "chips-scroll": { const t = $("#catChips"); t?.scrollBy({ left: +id * t.clientWidth * 0.7, behavior: "smooth" }); break; }
      case "catReg": ui.catReg = id; render(); break;
      case "statutF": ui.statutFiltre = id; render(); break;
      case "add": e.stopPropagation(); ajouterDepuisRef(id); render(); break;
      case "remove": if (supprimerRisque(id) !== false) render(); break;
      case "open": ouvrirRisque(id); break;
      case "perso": ajouterPerso(); break;
      case "pb-nouveau": ajouterProbleme(); break;
      case "toggle-action": {
        const r = findRisk(id); const a = r?.actions.find(x => x.id === el.dataset.aid);
        if (a) { a.fait = !a.fait; save(); if (a.fait) toast("💪 Action réalisée"); render(); }
        break;
      }
      case "quick-action": {
        const r = findRisk($("#qaRisk").value); const texte = $("#qaText").value.trim();
        if (!r || !texte) { toast("✋ Saisis le libellé de l'action"); return; }
        r.actions.push({ id: uid(), texte, responsable: "", echeance: $("#qaDate").value, fait: false, creeLe: today() });
        if (r.statut === "identifie") r.statut = "traitement";
        save(); render(); toast("✅ Action ajoutée");
        break;
      }
    }
  });

  document.addEventListener("change", e => {
    if (e.target.id === "projSel") { if (!e.target.value) return; S.actif = e.target.value; save(); allerA("projet"); }
    const p = proj(); const d = e.target.dataset || {};
    if (p && d.intRole) { const i = p.interlocuteurs.find(x => x.id === d.intRole); if (i) { i.role = e.target.value; save(); rafraichir(); } }
    if (p && d.intCopil) { const i = p.interlocuteurs.find(x => x.id === d.intCopil); if (i) { i.copil = e.target.checked; save(); rafraichir(); } }
    if (p && d.budget === "unite") { p.budget.unite = e.target.value; save(); }
    if (p && (d.f === "dateDebut" || d.f === "dateFin")) { p[d.f] = e.target.value; save(); render(); }
    if (p && d.f === "nom" && !e.target.value.trim()) { toast("✋ Le projet doit garder un nom"); p.nom = "Projet sans nom"; save(); render(); }
    if (e.target.id === "triSel") { ui.tri = e.target.value; render(); }
    if (e.target.id === "masquerClos") { ui.masquerClos = e.target.checked; render(); }
    if (e.target.id === "copilClos") { ui.copilClos = e.target.checked; render(); }
    if (e.target.id === "copilDetails") { ui.copilDetails = e.target.checked; render(); }
  });
  document.addEventListener("input", e => {
    if (e.target.id === "search") { ui.q = e.target.value; renderCatList(); }
    if (e.target.id === "searchAnnuaire") {
      ui.qAnnuaire = e.target.value; const pos = e.target.selectionStart; render();
      const el = $("#searchAnnuaire"); el.focus(); el.setSelectionRange(pos, pos);
    }
    const p = proj(); const d = e.target.dataset || {};
    if (!p || e.target.closest("#modal")) return;
    if (d.f && e.target.type !== "date") { p[d.f] = e.target.value; save(); if (d.f === "nom") renderProjectBar(); }
    if (d.budget === "montant") { p.budget.montant = e.target.value; save(); }
    if (d.lien) { const l = p.liens.find(x => x.id === d.lien); if (l) { l[d.k] = e.target.value; save(); } }
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { if (document.body.classList.contains("capture")) quitterCapture(); else closeModal(); }
    if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".kpi[data-act], .pf-card[data-act], .brand[data-act]")) { e.preventDefault(); e.target.click(); }
    if (e.key === "Enter" && e.target.id === "qaText") $("[data-act=quick-action]")?.click();
  });
  $("#modalBack").addEventListener("mousedown", e => { if (e.target.id === "modalBack") closeModal(); });

  // ═══════════════ Glisser-déposer
  let drag = null; // { type: "ref"|"risk", id }
  document.addEventListener("dragstart", e => {
    const card = e.target.closest?.("[data-ref]"); const chip = e.target.closest?.("[data-risk]");
    if (card) { drag = { type: "ref", id: card.dataset.ref }; card.classList.add("dragging"); }
    else if (chip) { drag = { type: "risk", id: chip.dataset.risk }; }
    else return;
    e.dataTransfer.effectAllowed = drag.type === "ref" ? "copy" : "move";
    e.dataTransfer.setData("text/plain", drag.id);
  });
  document.addEventListener("dragend", () => {
    drag = null;
    $$(".dragging").forEach(x => x.classList.remove("dragging"));
    $$(".over").forEach(x => x.classList.remove("over"));
  });
  document.addEventListener("dragover", e => {
    if (!drag) return;
    const dz = drag.type === "ref" ? e.target.closest("#dropzone") : e.target.closest(".cell");
    $$(".over").forEach(x => x !== dz && x.classList.remove("over"));
    if (dz) { e.preventDefault(); e.dataTransfer.dropEffect = drag.type === "ref" ? "copy" : "move"; dz.classList.add("over"); }
  });
  document.addEventListener("drop", e => {
    if (!drag) return;
    if (drag.type === "ref" && e.target.closest("#dropzone")) {
      e.preventDefault(); ajouterDepuisRef(drag.id); render();
    } else if (drag.type === "risk") {
      const cell = e.target.closest(".cell"); const r = findRisk(drag.id);
      if (cell && r) {
        e.preventDefault();
        const p = +cell.dataset.p, g = +cell.dataset.g;
        if (r.p !== p || r.g !== g) { setPG(r, p, g); toast(`🎯 R${numero(r)} → P${p} × ${severityCode()}${g} = ${p * g}`); }
        render();
      }
    }
    drag = null;
  });

  // Le logo et le nom ramènent au portefeuille (accueil)
  { const b = $(".brand"); if (b) { b.dataset.act = "portefeuille"; b.setAttribute("role", "button"); b.tabIndex = 0; b.title = "Retour à l'accueil : tous mes projets"; } }
  function appliquerVerrouDemo() {
    if (!DEMO_MODE) return;
    document.body.classList.add("demo-mode");
    document.querySelectorAll("button, [data-act]").forEach(el => {
      const safe = DEMO_NAV_ACTIONS.has(el.dataset.act) || ["rClose", "rOk"].includes(el.id) || el.matches(".nav-fleche");
      if (safe) return;
      if (el.tagName === "BUTTON") el.hidden = true; else el.classList.add("demo-inert");
    });
    document.querySelectorAll("input, textarea, select").forEach(el => {
      if (!DEMO_FILTER_IDS.has(el.id) && !DEMO_CHANGE_IDS.has(el.id)) el.disabled = true;
    });
    document.querySelectorAll('[contenteditable="true"]').forEach(el => el.setAttribute("contenteditable", "false"));
  }
  window.I18N.ready.then(() => {
    if (!DEMO_MODE) { render(); initFichier(); return; }
    document.title = window.I18N.t("demo.title");
    const sousTitre = $(".brand-sub"); if (sousTitre) sousTitre.textContent = window.I18N.t("demo.readOnly");
    new MutationObserver(appliquerVerrouDemo).observe(document.body, { childList: true, subtree: true });
    appliquerVerrouDemo();
    (async () => {
      try {
        const names = ["_commun.json", "DEMO - Portail RH en ligne.json", "SIGN - Signature électronique des contrats.json", "NDF - Notes de frais dématérialisées.json"];
        // un fichier de démonstration absent ne bloque plus la vitrine : on montre ceux qui sont là
        const responses = await Promise.all(names.map(name => fetch(encodeURI(name)).catch(() => null)));
        if (!responses[0]?.ok) throw new Error("Fichier commun de la vitrine introuvable");
        const manquants = names.filter((n, i) => !responses[i]?.ok); if (manquants.length) console.warn("Vitrine : fichiers absents", manquants);
        const [commun, ...entries] = await Promise.all(responses.map(r => r?.ok ? r.json().catch(() => null) : null)).then(L => [L[0], ...L.slice(1).filter(Boolean)]);
        const projets = entries.filter(d => d.type === "projet" && d.projet?.id).map(d => ({ p: d.projet, nom: `${d.projet.code} - ${d.projet.nom}.json` }));
        const personnes = entries.flatMap(d => Array.isArray(d.personnes) ? d.personnes : []);
        if (!projets.length) throw new Error("Aucun projet de démonstration disponible");
        chargerDepuisDossier({ projets, personnes, commun });
        fichier.etat = "ok"; ui.ecran = "portefeuille"; ui.module = "cockpit"; ui.vue = "dashboard";
        render(); appliquerVerrouDemo();
      } catch (error) {
        console.error(error);
        $("#main").innerHTML = `<div class="connexion"><span class="hero">🧭</span><h1>${window.I18N.t("demo.unavailableTitle")}</h1><p class="muted">${window.I18N.t("demo.unavailableBody")}</p></div>`;
      }
    })();
  });
