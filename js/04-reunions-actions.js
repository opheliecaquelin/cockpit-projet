// Cockpit Projet · 04-reunions-actions.js : Kick-off, backlog de démarrage, décisions et actions, tâches de préparation, Aujourd'hui, comptes rendus, jours fériés.
// Les fichiers js/ se chargent dans l'ordre (voir index.html) et partagent leurs déclarations.
"use strict";

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Kick-off : préparer la réunion de lancement et son support
  // ═══════════════════════════════════════════════════════════════
  const KICK_DIAPOS = [
    { id: "titre", nom: "Page de titre", duree: 0 },
    { id: "odj", nom: "Ordre du jour", duree: 0 },
    { id: "contexte", nom: "Contexte, enjeux et objectifs", duree: 15 },
    { id: "perimetre", nom: "Périmètre : inclus / exclu", duree: 10 },
    { id: "equipe", nom: "Équipe et rôles", duree: 15 },
    { id: "gouvernance", nom: "Gouvernance et rituels", duree: 10 },
    { id: "planning", nom: "Planning et jalons clés", duree: 15 },
    { id: "risques", nom: "Premiers risques identifiés", duree: 10 },
    { id: "regles", nom: "Règles du jeu et outils", duree: 10 },
    { id: "etapes", nom: "Prochaines étapes", duree: 5 },
    { id: "questions", nom: "Questions et tour de table", duree: 10 },
  ];
  const REGLES_KICK = [
    "Les décisions sont tracées dans le journal des décisions",
    "Toute demande de changement de périmètre passe par une demande formalisée",
    "Les comptes rendus sont diffusés sous 48 h",
    "Un point bloquant est remonté au chef de projet dès qu'il apparaît",
    "Les documents du projet sont rangés dans l'espace partagé",
  ];
  const KICK_CHECK = [
    { id: "sponsor", quand: "avant", lib: "Caler la date et la liste des participants avec le sponsor" },
    { id: "invit", quand: "avant", lib: "Envoyer l'invitation (au moins 10 jours avant)" },
    { id: "fiche", quand: "avant", lib: "Compléter la fiche projet : enjeu, objectifs, périmètre", auto: p => !!(p.enjeu && p.objectifs && (p.perimetreIn || p.perimetreOut)), lien: `data-act="pp-vue" data-id="fiche" data-module="identite"` },
    { id: "equipe", quand: "avant", lib: "Renseigner l'équipe et les rôles", auto: p => p.interlocuteurs.length >= 2, lien: `data-act="pp-vue" data-id="fiche" data-module="identite"` },
    { id: "raci", quand: "avant", lib: "Remplir la matrice RACI", auto: p => raciDe(p).activites.some(a => Object.keys(p.raci.cells[a.id] || {}).length), lien: `data-act="pp-vue" data-id="raci" data-module="identite"` },
    { id: "planning", quand: "avant", lib: "Poser le planning et les jalons clés", auto: p => !!(p.planning?.methode && p.planning.jalons.length), lien: `data-act="module" data-id="planif"` },
    { id: "risques", quand: "avant", lib: "Identifier les premiers risques", auto: p => p.risques.length > 0, lien: `data-act="module" data-id="risques"` },
    { id: "support", quand: "avant", lib: "Préparer le support (diapos cochées ci-contre)" },
    { id: "relu", quand: "avant", lib: "Faire relire le support par le sponsor" },
    { id: "salle", quand: "avant", lib: "Réserver la salle et / ou le lien visio" },
    { id: "cr", quand: "apres", lib: "Diffuser le compte rendu", auto: (p, r) => !!r.cr?.diffuseLe },
    { id: "partage", quand: "apres", lib: "Partager le support et les liens utiles (espace documentaire, outil de suivi)" },
    { id: "backlog", quand: "apres", lib: "Importer le backlog de démarrage dans ClickUp ou Jira", lien: `data-act="bl-type"` },
  ];
  Object.assign(ui, { kickSel: null });

  const lancementsDe = p => (p.planning?.reunions || []).filter(r => r.type === "lancement" && !r.annulee).sort((a, b) => a.date.localeCompare(b.date));
  function lancementChoisi(p) {
    const L = lancementsDe(p);
    let r = L.find(x => x.id === ui.kickSel);
    if (!r) { r = L.find(x => x.date >= today()) || L[L.length - 1]; ui.kickSel = r?.id || null; }
    return r;
  }
  function kickDe(p, r) {
    r.kick = r.kick || {};
    const k = r.kick;
    k.check = k.check || {};
    if (k.messages == null) k.messages = "";
    if (k.regles == null) k.regles = REGLES_KICK.join("\n");
    if (k.outils == null) k.outils = "";
    if (k.etapes == null) k.etapes = "";
    if (k.questions == null) k.questions = "";
    if (!k.diapos) k.diapos = estPetit(p) ? KICK_PETIT.slice() : KICK_DIAPOS.map(x => x.id);
    return k;
  }
  const kickCoche = (p, r, c) => r.kick?.check?.[c.id] ?? (c.auto ? c.auto(p, r) : false);
  const plVide = () => ({ methode: null, reunions: [], sprints: [], jalons: [], phases: [], types: typesParDefaut("agile") });

  // Fréquence lisible de chaque type de réunion actif
  function rituels(p, depuis = today()) {
    const pl = p.planning; if (!pl?.types) return [];
    const T = pl.types; const t = depuis;
    const freq = {
      copil: x => x.regle === "sprints" ? `tous les ${x.tousLes} sprints` : x.regle === "jalons" ? "à chaque jalon" : "tous les mois",
      cadrage: () => "en début de projet",
      entretien: x => `${x.nombre || 3} entretien(s), un par semaine`,
      avancement: x => `toutes les ${x.tousLes || 2} semaines, le ${JOURS[x.jourSemaine ?? 4]}`,
      planning: () => "au début de chaque sprint", affinage: () => "pendant chaque sprint",
      revue: () => "à la fin de chaque sprint", retro: () => "à la fin de chaque sprint",
      cloture: () => "en fin de projet",
    };
    return Object.keys(freq).filter(k => T[k]?.actif && (!TYPES_REU[k].agile || pl.sprints.length)).map(k => {
      const proch = pl.reunions.filter(r => r.type === k && !r.annulee && r.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0];
      return { k, T: TYPES_REU[k], freq: freq[k](T[k]), proch };
    });
  }
  function outilsKick(p) {
    const b = backlogDe(p); const L = [];
    if (b.url || b.outil) L.push(`${OUTILS_BL[b.outil] || "Outil de suivi"}${b.url ? ` : ${b.url}` : ""}`);
    return [...L, ...lignes(lancementChoisi(p)?.kick?.outils)];
  }

  // Ordre du jour du kick-off = diapos cochées
  function odjKickoff(p, r) {
    const k = kickDe(p, r); const pl = p.planning || plVide();
    const I = (titre, duree, details = []) => ({ titre, duree, details: details.filter(Boolean) });
    const jal = pl.jalons.filter(j => j.date && !j.atteint).sort((a, b) => a.date.localeCompare(b.date));
    const det = {
      contexte: [p.enjeu ? `Enjeu : ${p.enjeu}` : "", ...lignes(p.objectifs).slice(0, 3)],
      perimetre: [p.perimetreIn ? `Inclus : ${tronque(p.perimetreIn.replace(/\n/g, ", "), 120)}` : "", p.perimetreOut ? `Exclu : ${tronque(p.perimetreOut.replace(/\n/g, ", "), 120)}` : ""],
      equipe: p.interlocuteurs.slice(0, 6).map(i => `${i.role} : ${personne(i.personneId)?.nom || "?"}`),
      gouvernance: rituels(p, r.date).filter(x => ["copil", "avancement", "revue"].includes(x.k)).map(x => `${x.T.nom} : ${x.freq}`),
      planning: [pl.methode ? `Méthode : ${METHODES[pl.methode].nom}` : "", ...jal.slice(0, 4).map(j => `${j.nom} · ${fmtJM(j.date)}`)],
      risques: syntheseRisques(p).ouverts.sort((a, b) => crit(b) - crit(a)).slice(0, 3).map(x => nomR(p, x)),
      regles: lignes(k.regles).slice(0, 3),
      etapes: lignes(k.etapes).slice(0, 3),
      questions: lignes(k.questions).slice(0, 3),
    };
    return KICK_DIAPOS.filter(x => x.duree && k.diapos.includes(x.id)).map(x => I(x.nom, x.duree, det[x.id] || []));
  }

  function planifierLancement(p) {
    const pl = conteneurReunions(p);
    const date = ouvre(p.dateDebut && p.dateDebut > today() ? p.dateDebut : today());
    const r = { id: uid(), auto: false, horsPlanning: !pl.methode, type: "lancement", date, dateInitiale: date, heure: TYPES_REU.lancement.heure, duree: TYPES_REU.lancement.duree, titre: "", notes: "", annulee: false, verrou: false };
    pl.reunions.push(r); kickDe(p, r); ui.kickSel = r.id;
    return r;
  }

  function vueKickoff(p) {
    const r = lancementChoisi(p);
    if (!r) return `<div class="empty" style="max-width:640px;margin:0 auto"><span class="big">🚀</span><h3>Aucune réunion de lancement</h3>
      <p class="muted">Planifie le kick-off : l'outil prépare la liste de contrôle, l'ordre du jour et les diapos à partir de la fiche projet, du planning et des risques.</p>
      <button class="btn" data-act="ko-planifier">🚀 Planifier la réunion de lancement</button></div>`;
    const k = kickDe(p, r); const odj = odjKickoff(p, r); const total = odj.reduce((n, x) => n + x.duree, 0);
    const actifs = r.participants || participantsDefaut(p, r);
    const ligneCheck = c => { const on = kickCoche(p, r, c); const detecte = c.auto && k.check[c.id] == null && on;
      return `<label class="type-row"><input type="checkbox" data-act="ko-check" data-id="${c.id}" ${on ? "checked" : ""}><span style="${on ? "text-decoration:line-through;color:var(--muted)" : ""}">${esc(c.lib)}</span>${detecte ? `<span class="pill soft" title="Coché automatiquement : l'information est déjà dans l'outil">détecté</span>` : ""}<span class="spacer"></span>${c.lien && !on ? `<span class="link" ${c.lien}>Ouvrir</span>` : ""}</label>`; };
    const avant = KICK_CHECK.filter(c => c.quand === "avant"), apres = KICK_CHECK.filter(c => c.quand === "apres");
    const nb = KICK_CHECK.filter(c => kickCoche(p, r, c)).length;
    const J = diffJ(today(), r.date);
    return `
      <div class="toolbar">
        <h2 style="margin:0">🚀 Préparer le kick-off</h2>
        ${lancementsDe(p).length > 1 ? `<select class="inp" id="koSel" style="width:auto">${lancementsDe(p).map(x => `<option value="${x.id}" ${x.id === r.id ? "selected" : ""}>${esc(titreReu(x, new Map()))} · ${fmtDate(x.date)}</option>`).join("")}</select>` : ""}
        <span class="spacer"></span>
        <button class="btn ghost small" data-act="pl-open" data-k="reunion" data-id="${r.id}" title="Date, heure, durée, participants">🗓️ Date et heure</button>
        <button class="btn ghost small" data-act="cr-ouvrir" data-id="${r.id}">📝 Compte rendu</button>
        <button class="btn ghost small" data-act="ko-copier">📋 Copier l'ordre du jour</button>
        ${p.planning?.methode ? `<button class="btn ghost small" data-act="in-ics" data-id="${r.id}">📅 Invitation .ics</button>` : ""}
        <button class="btn small" data-act="in-vue" data-id="kdiapos">🖼️ Voir les diapos →</button>
      </div>
      <p class="muted" style="margin-top:-6px;font-size:.88rem">${fmtCourt(r.date)} à ${heureOk(r.heure).replace(":", "h")} · ${r.duree || 90} min · ${J > 0 ? `dans ${J} jour(s)` : J === 0 ? "aujourd'hui" : `il y a ${-J} jour(s)`}.</p>
      <div class="prep-grid">
        <div style="display:grid;gap:16px;align-content:start">
          <section class="panel" data-pli="ko-check" data-pli-ouvert><div class="row" style="margin-bottom:6px"><h3 style="margin:0">✅ Liste de contrôle</h3><span class="spacer"></span><span class="pill ${nb === KICK_CHECK.length ? "ok" : "soft"}">${nb} / ${KICK_CHECK.length}</span></div>
            <div class="muted" style="font-size:.8rem;margin:4px 0">Avant la réunion</div>${avant.map(ligneCheck).join("")}
            <div class="muted" style="font-size:.8rem;margin:10px 0 4px">Après la réunion</div>${apres.map(ligneCheck).join("")}
            <div class="aide">« détecté » : l'outil a trouvé l'information (fiche, planning, risques…). Tu peux toujours cocher ou décocher à la main.</div></section>
          <section class="panel"><h3>💬 Messages clés</h3><textarea class="inp" rows="3" data-kick="messages" placeholder="Ce que chacun doit retenir en sortant. Un message par ligne">${esc(k.messages)}</textarea>
            <div class="aide">Affichés sur la diapo « Contexte, enjeux et objectifs ».</div></section>
          <section class="panel"><h3>🤝 Règles du jeu</h3><textarea class="inp" rows="5" data-kick="regles" placeholder="Une règle par ligne">${esc(k.regles)}</textarea></section>
          <section class="panel"><h3>🧰 Outils et espaces partagés</h3><textarea class="inp" rows="3" data-kick="outils" placeholder="Ex : Espace documentaire : lien… · Canal Teams : …">${esc(k.outils)}</textarea>
            <div class="aide">${backlogDe(p).outil || backlogDe(p).url ? `L'outil de suivi du backlog (${esc(OUTILS_BL[backlogDe(p).outil] || "lien")}) est ajouté automatiquement.` : `Le lien vers ClickUp / Jira de la fiche d'identité sera ajouté automatiquement.`}</div></section>
          <section class="panel"><h3>➡️ Prochaines étapes</h3><textarea class="inp" rows="3" data-kick="etapes" placeholder="Une étape par ligne. Les réunions et jalons à venir sont ajoutés automatiquement">${esc(k.etapes)}</textarea></section>
          <section class="panel"><h3>❓ Points à valider en séance</h3><textarea class="inp" rows="3" data-kick="questions" placeholder="Une question par ligne. Ex : valider la disponibilité des référents métier">${esc(k.questions)}</textarea></section>
        </div>
        <div style="display:grid;gap:16px;align-content:start">
          <section class="panel" data-pli="diapos"><h3>🖼️ Diapos à présenter</h3>
            ${KICK_DIAPOS.map(x => `<label class="type-row"><input type="checkbox" data-act="ko-diapo" data-id="${x.id}" ${k.diapos.includes(x.id) ? "checked" : ""}><span>${x.nom}</span><span class="spacer"></span>${x.duree ? `<span class="muted" style="font-size:.8rem">${x.duree} min</span>` : ""}</label>`).join("")}</section>
          <section class="panel"><div class="row" style="margin-bottom:6px"><h3 style="margin:0">📋 Ordre du jour</h3><span class="spacer"></span><span class="pill ${total > (r.duree || 90) ? "warn" : "soft"}" title="${total > (r.duree || 90) ? "Plus long que la réunion prévue" : ""}">${total} min / ${r.duree || 90}</span></div>${odjHtml(odj)}
            <div class="aide">Il suit les diapos cochées et sert aussi de trame au compte rendu.</div></section>
          <section class="panel" data-pli="participants"><h3>👥 Participants</h3>
            ${p.interlocuteurs.length ? p.interlocuteurs.map(i => `<label class="type-row"><input type="checkbox" data-act="ko-part" data-id="${i.id}" ${actifs.includes(i.id) ? "checked" : ""}><span>${esc(personne(i.personneId)?.nom || "?")} <span class="muted" style="font-size:.8rem">· ${esc(i.role)}</span></span></label>`).join("") : `<p class="muted">Aucun interlocuteur. <span class="link" data-act="module" data-id="identite">En ajouter</span></p>`}
            <div class="aide">Par défaut : tous les interlocuteurs du projet.</div></section>
        </div>
      </div>`;
  }

  function vueDiaposKick(p) {
    const r = lancementChoisi(p); if (!r) return vueKickoff(p);
    const k = kickDe(p, r); const ids = KICK_DIAPOS.map(x => x.id).filter(id => k.diapos.includes(id));
    if (!ids.length) return `<div class="empty">Aucune diapo cochée. <span class="link" data-act="in-vue" data-id="kickoff">Préparer le kick-off</span></div>`;
    ui.deckIdx = Math.min(ui.deckIdx, ids.length - 1);
    const W = Math.min(1280, largeurDispo());
    const slides = ids.map((id, i) => `<section class="slide ${i === ui.deckIdx ? "courante" : ""}" style="max-width:${W}px">${diapoKick(id, p, r, W)}<div class="slide-foot">${esc(p.nom)} · Réunion de lancement · ${fmtDate(r.date)}<span class="spacer"></span>${i + 1} / ${ids.length}</div></section>`).join("");
    return `
      <div class="toolbar cp-tools">
        <h2 style="margin:0">🖼️ Diapos kick-off</h2><span class="muted">${ids.length} diapo(s)</span><span class="spacer"></span>
        <button class="btn ghost small" data-act="in-vue" data-id="kickoff">✏️ Préparer / choisir les diapos</button>
        <button class="btn" data-act="in-capture">⛶ Mode capture</button>
      </div>
      <div class="deck-nav cp-exit"><button class="btn ghost small" data-act="in-deck" data-id="-1">←</button><span>${ui.deckIdx + 1} / ${ids.length}</span><button class="btn ghost small" data-act="in-deck" data-id="1">→</button><button class="btn ghost small" data-act="quit-capture">✕ Quitter (Échap)</button></div>
      <div class="deck">${slides}</div>
      <p class="muted cp-tools" style="font-size:.82rem">En mode capture, une seule diapo s'affiche : capture-la (Windows + Maj + S), puis passe à la suivante avec la flèche → du clavier.</p>`;
  }

  function diapoKick(id, p, r, W) {
    const k = kickDe(p, r); const pl = p.planning || plVide(); const t = today();
    const titre = (txt, sous = "") => `<div class="slide-titre"><h2>${txt}</h2>${sous ? `<span class="muted">${sous}</span>` : ""}</div>`;
    const liste = (L, vide) => L.length ? `<ul class="slide-list">${L.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="muted">${vide}</p>`;
    const aCompleter = (txt, mod) => `<p class="muted">${txt} <span class="link cp-tools" data-act="module" data-id="${mod}">compléter</span></p>`;
    switch (id) {
      case "titre": {
        const pa = participantsReu(p, r);
        return `<div class="slide-cover"><div class="project-emoji" style="width:72px;height:72px;font-size:2.4rem" data-mono="${esc(monoProjet(p))}">${esc(p.emoji)}</div>
          <div class="cover-nom">${esc(p.nom)}</div><div class="cover-sous">🚀 Réunion de lancement · ${fmtCourt(r.date)} ${new Date(r.date + "T00:00").getFullYear()}</div>
          ${p.code ? `<span class="code-pill">${esc(p.code)}</span>` : ""}
          ${pa.length ? `<div class="cover-part">${pa.map(x => `<span>${esc(x.nom)} <span class="muted">· ${esc(x.role)}</span></span>`).join("")}</div>` : ""}</div>`;
      }
      case "odj": {
        let h = heureOk(r.heure);
        return titre("Ordre du jour") + `<ol class="odj big">${odjKickoff(p, r).map(x => { const deb = h; h = plusMinutes(r.date, h, x.duree).h; return `<li><span class="odj-h">${deb.replace(":", "h")}</span><b>${esc(x.titre)}</b> <span class="muted">· ${x.duree} min</span></li>`; }).join("")}</ol>`;
      }
      case "contexte": return titre("Contexte, enjeux et objectifs") + `<div class="slide-2col">
          <div><h3>Contexte</h3>${p.description ? `<p style="white-space:pre-line;margin:0">${esc(p.description)}</p>` : aCompleter("Contexte non renseigné.", "identite")}
            ${p.enjeu ? `<h3 style="margin-top:16px">Enjeu</h3><blockquote style="margin:0;padding:8px 14px;border-left:4px solid var(--primary);font-size:1.05rem">${esc(p.enjeu)}</blockquote>` : ""}</div>
          <div><h3>🎯 Objectifs</h3>${lignes(p.objectifs).length ? liste(lignes(p.objectifs)) : aCompleter("Objectifs non renseignés.", "identite")}
            ${lignes(k.messages).length ? `<h3 style="margin-top:16px">💬 À retenir</h3>${liste(lignes(k.messages))}` : ""}</div></div>`;
      case "perimetre": return titre("Périmètre") + `<div class="slide-2col" style="grid-template-columns:1fr 1fr">
          <div><h3>✅ Ce qui est inclus</h3>${lignes(p.perimetreIn).length ? liste(lignes(p.perimetreIn)) : aCompleter("À préciser.", "identite")}</div>
          <div><h3>⛔ Ce qui est exclu</h3>${lignes(p.perimetreOut).length ? liste(lignes(p.perimetreOut)) : aCompleter("À préciser.", "identite")}</div></div>`;
      case "equipe": {
        const I = p.interlocuteurs; const R = raciDe(p);
        const cartes = I.map(i => { const x = personne(i.personneId) || {}; const ini = String(x.nom || "?").split(/\s+/).map(m => m[0]).slice(0, 2).join("").toUpperCase();
          return `<div class="kv" style="align-items:center;gap:10px"><span class="row" style="gap:10px"><span class="pill soft" style="min-width:34px;justify-content:center">${esc(ini)}</span><span><b>${esc(x.nom || "?")}</b><div class="muted" style="font-size:.8rem">${esc([x.fonction, x.entite].filter(Boolean).join(" · "))}</div></span></span><span>${esc(i.role)}${i.copil ? ` <span class="pill soft">copil</span>` : ""}</span></div>`; }).join("");
        const raci = R.activites.length ? `<h3>Qui fait quoi (RACI)</h3><table class="slide-table"><thead><tr><th>Activité</th><th>Responsable (R)</th><th>Valide (A)</th></tr></thead><tbody>${R.activites.slice(0, 7).map(a => {
            const qui = l => I.filter(i => R.cells[a.id]?.[i.id] === l).map(i => prenomNom(personne(i.personneId)?.nom)).join(", ") || "—";
            return `<tr><td>${esc(a.nom)}</td><td>${esc(qui("R"))}</td><td>${esc(qui("A"))}</td></tr>`; }).join("")}</tbody></table>` : "";
        return titre("Équipe et rôles", `${I.length} interlocuteur(s)`) + (I.length ? `<div class="${raci ? "slide-2col" : ""}"><div>${cartes}</div>${raci ? `<div>${raci}</div>` : ""}</div>` : aCompleter("Aucun interlocuteur.", "identite"));
      }
      case "gouvernance": {
        const R = rituels(p, r.date); const cop = p.interlocuteurs.filter(i => i.copil).map(i => personne(i.personneId)?.nom).filter(Boolean);
        return titre("Gouvernance et rituels") + `<div class="slide-2col">
          <div>${R.length ? `<table class="slide-table big"><thead><tr><th>Instance</th><th>Fréquence</th><th>Prochaine</th></tr></thead><tbody>${R.map(x => `<tr><td>${x.T.emoji} <b>${esc(x.T.nom)}</b></td><td>${esc(x.freq)}</td><td class="muted">${x.proch ? fmtJM(x.proch.date) : "—"}</td></tr>`).join("")}</tbody></table>` : aCompleter("Planning non posé : les instances ne sont pas encore définies.", "planif")}</div>
          <div><h3>🏛️ Membres du copil</h3>${liste(cop, "À définir (case « copil » dans la fiche d'identité).")}</div></div>`;
      }
      case "planning": {
        if (!pl.methode) return titre("Planning et jalons clés") + aCompleter("Le planning n'est pas encore posé.", "planif");
        const jal = pl.jalons.filter(j => j.date).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
        return titre("Planning et jalons clés", `${METHODES[pl.methode].emoji} ${METHODES[pl.methode].nom}${p.dateFin ? ` · fin prévue le ${fmtDate(p.dateFin)}` : ""}`)
          + `<div class="hf-wrap hf-fit">${friseHorizontale(p, W - 64, { periode: "tout", ...ui.hOpts })}</div>`
          + (jal.length ? `<div class="hf-tiles" style="margin-top:12px">${jal.map(j => `<div><span>◆ ${esc(tronque(j.nom, 30))}</span><b>${fmtJM(j.date)}</b><small>${new Date(j.date + "T00:00").getFullYear()}</small></div>`).join("")}</div>` : "");
      }
      case "risques": {
        const s = syntheseRisques(p); const top = s.ouverts.slice().sort((a, b) => crit(b) - crit(a)).slice(0, 6);
        return titre("Premiers risques identifiés", `${s.ouverts.length} risque(s) ouvert(s)`) + (s.ouverts.length ? `<div class="slide-2col">
          <div>${miniMatrice(s.ouverts)}</div>
          <div>${top.map(x => `<div class="slide-risk"><span class="crit ${niveau(crit(x))}">${crit(x)}</span><div style="flex:1"><b>R${p.risques.indexOf(x) + 1} · ${esc(x.titre)}</b>${x.responsable ? `<div class="muted" style="font-size:.82rem">👤 ${esc(x.responsable)}</div>` : ""}</div></div>`).join("")}
            <p class="muted" style="font-size:.85rem;margin-top:10px">Chacun peut signaler un nouveau risque au chef de projet à tout moment.</p></div></div>` : aCompleter("Aucun risque identifié pour l'instant.", "risques"));
      }
      case "regles": {
        const O = outilsKick(p);
        return titre("Règles du jeu et outils") + `<div class="slide-2col">
          <div><h3>🤝 Règles de fonctionnement</h3>${liste(lignes(k.regles), "Aucune règle saisie.")}</div>
          <div><h3>🧰 Outils et espaces partagés</h3>${liste(O, "Aucun outil saisi.")}</div></div>`;
      }
      case "etapes": {
        const fin = addJ(r.date, 30);
        const reus = pl.reunions.filter(x => !x.annulee && x.date > r.date && x.date <= fin && !TYPES_REU[x.type]?.agile).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
        const jal = pl.jalons.filter(j => j.date && !j.atteint && j.date >= r.date).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
        return titre("Prochaines étapes") + `<div class="slide-2col">
          <div><h3>➡️ Dans les prochaines semaines</h3>${liste(lignes(k.etapes), "Aucune étape saisie.")}</div>
          <div>${reus.length ? `<h3>🗓️ Rendez-vous</h3><ul class="slide-list">${reus.map(x => `<li>${(TYPES_REU[x.type] || TYPES_REU.libre).emoji} ${esc(titreReu(x, numerosCopil(pl)))} · ${fmtDate(x.date)}</li>`).join("")}</ul>` : ""}
            ${jal.length ? `<h3 style="margin-top:14px">◆ Jalons</h3><ul class="slide-list">${jal.map(j => `<li><b>${esc(j.nom)}</b> · ${fmtDate(j.date)}</li>`).join("")}</ul>` : ""}
            ${!reus.length && !jal.length ? `<p class="muted">Aucun rendez-vous planifié dans le mois qui suit.</p>` : ""}</div></div>`;
      }
      case "questions": {
        const Q = lignes(k.questions);
        return titre("Questions et tour de table") + (Q.length ? `<h3>Points à valider ensemble</h3><ol class="slide-decisions">${Q.map(x => `<li><span>${esc(x)}</span><span class="decision-box">☐ Validé&nbsp;&nbsp; ☐ À revoir</span></li>`).join("")}</ol>` : "")
          + `<div style="flex:1;display:flex;align-items:center;justify-content:center;font-size:3rem;color:var(--primary);min-height:${Q.length ? 120 : 260}px">Vos questions ?</div>`;
      }
    }
    return "";
  }

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !el.dataset.act.startsWith("ko-")) return;
    const p = proj(); if (!p) return; const { act, id } = el.dataset;
    if (act === "ko-ouvrir") { e.stopPropagation(); ui.kickSel = id; ui.vueInst = "kickoff"; ui.crSel = null; render(); window.scrollTo(0, 0); return; }
    if (act === "ko-planifier") { planifierLancement(p); save(); render(); toast("🚀 Réunion de lancement planifiée : ajuste la date avec « Date et heure »"); return; }
    const r = lancementChoisi(p); if (!r) return; const k = kickDe(p, r);
    if (act === "ko-check") { k.check[id] = el.checked; save(); render(); }
    if (act === "ko-diapo") { k.diapos = el.checked ? KICK_DIAPOS.map(x => x.id).filter(x => k.diapos.includes(x) || x === id) : k.diapos.filter(x => x !== id); save(); render(); }
    if (act === "ko-part") { const cur = r.participants || participantsDefaut(p, r); r.participants = el.checked ? [...new Set([...cur, id])] : cur.filter(x => x !== id); save(); render(); }
    if (act === "ko-copier") {
      const txt = `Réunion de lancement · ${p.nom} · ${fmtDate(r.date)} à ${heureOk(r.heure).replace(":", "h")}\n\n${odjTexte(odjKickoff(p, r))}`;
      (navigator.clipboard?.writeText(txt) || Promise.reject()).then(() => toast("📋 Ordre du jour copié : colle-le dans ton invitation")).catch(() => toast("Copie impossible dans ce navigateur"));
    }
  });
  document.addEventListener("change", e => {
    if (e.target.id === "koSel") { ui.kickSel = e.target.value; ui.deckIdx = 0; render(); }
    if (e.target.dataset?.kick) render();
  });
  document.addEventListener("input", e => {
    const f = e.target.dataset?.kick; if (!f) return;
    const p = proj(); const r = p && lancementChoisi(p); if (!r) return;
    kickDe(p, r)[f] = e.target.value; save();
  });

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Backlog de démarrage : CSV à importer dans ClickUp ou Jira
  // ═══════════════════════════════════════════════════════════════
  // [titre, description, priorité 1 haute · 2 normale · 3 basse, rôle, ancre (d début · k kick-off · m MEP · f fin) + décalage en jours, récurrence, critère de fin]
  const BACKLOG_TYPE = [
    { id: "cadrage", nom: "Cadrage", emoji: "🧭", taches: [
      ["Rédiger la fiche projet", "Objectifs, périmètre inclus et exclu, contexte. Base : la fiche d'identité du Cockpit.", 1, "Chef de projet", "d+3", "", "Fiche relue par le sponsor"],
      ["Valider les objectifs avec le sponsor", "Entretien avec le sponsor pour confirmer les objectifs et l'enjeu.", 1, "Sponsor", "d+5", "", "Objectifs validés par écrit"],
      ["Cartographier les parties prenantes", "Lister les personnes concernées, leur rôle, leur influence et leur attente.", 2, "Chef de projet", "d+5", "", "Liste partagée avec l'équipe"],
      ["Définir les critères de succès et les KPI", "Indicateurs mesurables : cible, mode de mesure, échéance.", 2, "Product Owner", "d+10", "", "KPI validés en cadrage"],
      ["Estimer le budget et les ressources", "Charge par profil, coûts externes, licences.", 2, "Chef de projet", "d+10", "", "Estimation partagée avec le sponsor"],
      ["Identifier les contraintes", "Réglementaires, techniques, calendrier, sécurité, achats.", 2, "Chef de projet", "d+10", "", "Contraintes listées dans la note de cadrage"],
      ["Identifier les premiers risques", "Atelier risques ; saisir les risques dans le Radar à Risques du Cockpit.", 1, "Chef de projet", "d+10", "", "Risques saisis et notés"],
      ["Valider le cadrage (Go / No Go)", "Présenter la note de cadrage au comité de pilotage.", 1, "Sponsor", "d+20", "", "Décision tracée dans le journal des décisions"],
    ] },
    { id: "lancement", nom: "Organisation et lancement", emoji: "🚀", taches: [
      ["Constituer l'équipe et définir les rôles (RACI)", "Nommer les interlocuteurs et remplir la matrice RACI.", 1, "Chef de projet", "k-7", "", "RACI validé (1 A et au moins 1 R par activité)"],
      ["Définir la gouvernance", "Comités, fréquence, participants, circuit de décision.", 1, "Chef de projet", "k-7", "", "Gouvernance présentée au kick-off"],
      ["Planifier les cérémonies et les réunions récurrentes", "Sprints, copils, points d'avancement : export .ics depuis le Cockpit.", 2, "Chef de projet", "k-5", "", "Invitations envoyées"],
      ["Mettre en place les outils", "Espace ClickUp / Jira, espace documentaire, canal d'équipe.", 2, "Chef de projet", "k-5", "", "Accès ouverts à toute l'équipe"],
      ["Construire le planning macro et les jalons", "Phases, jalons clés, date de mise en production.", 1, "Chef de projet", "k-5", "", "Planning présenté au kick-off"],
      ["Préparer le support de kick-off", "Diapos générées par le Cockpit (Réunions & copils › Préparer le kick-off).", 1, "Chef de projet", "k-3", "", "Support relu par le sponsor"],
      ["Animer la réunion de lancement", "Présentation du projet, de l'équipe, des règles du jeu et des prochaines étapes.", 1, "Chef de projet", "k+0", "", "Réunion tenue"],
      ["Diffuser le compte rendu du kick-off", "Compte rendu + support partagés à tous les participants.", 2, "Chef de projet", "k+2", "", "CR diffusé"],
    ] },
    { id: "besoin", nom: "Définition du besoin", emoji: "📋", taches: [
      ["Recueillir les besoins", "Entretiens utilisateurs et ateliers métier.", 1, "Product Owner", "k+10", "", "Synthèse des entretiens partagée"],
      ["Rédiger les exigences / user stories prioritaires", "Format : en tant que… je veux… afin de…, avec critères d'acceptation.", 1, "Product Owner", "k+20", "", "Stories prêtes pour le premier sprint"],
      ["Prioriser le backlog produit", "MoSCoW ou valeur / effort, avec le métier.", 1, "Product Owner", "k+20", "", "Backlog trié et partagé"],
      ["Définir la « Definition of Done »", "Critères communs pour dire qu'un élément est terminé.", 2, "Product Owner", "k+10", "", "DoD validée par l'équipe"],
      ["Valider le périmètre de la V1 / MVP", "Arbitrer ce qui entre dans la première version.", 1, "Sponsor", "k+25", "", "Décision tracée"],
    ] },
    { id: "specs", nom: "Spécifications", emoji: "📐", appr: "make", taches: [
      ["Rédiger les spécifications fonctionnelles", "Règles de gestion, écrans, cas d'usage, à partir de l'expression de besoin.", 1, "Product Owner", "k+25", "", "Spécifications relues par le métier"],
      ["Rédiger le dossier d'architecture", "Choix techniques, interfaces, sécurité, exploitation (template du Cockpit).", 1, "Architecte", "k+25", "", "Dossier validé par l'architecte et la sécurité"],
      ["Définir les exigences non fonctionnelles", "Performances, disponibilité, sécurité, accessibilité.", 2, "Architecte", "k+20", "", "Exigences chiffrées"],
      ["Faire valider les maquettes", "Maquettes des écrans principaux montrées aux utilisateurs clés.", 2, "Product Owner", "k+30", "", "Maquettes validées"],
    ] },
    { id: "dev", nom: "Développement", emoji: "💻", appr: "make", taches: [
      ["Mettre en place les environnements", "Développement, recette, préproduction ; accès de l'équipe.", 1, "Équipe projet", "k+15", "", "Environnements disponibles"],
      ["Mettre en place l'intégration continue", "Build, tests automatiques et déploiement en recette.", 2, "Développeur", "k+20", "", "Chaque livraison est testée automatiquement"],
      ["Développer les fonctions prioritaires", "Selon le backlog priorisé, sprint après sprint.", 1, "Développeur", "m-45", "Chaque sprint", "Fonctions livrées en recette"],
      ["Faire les tests de performance et de sécurité", "Tests de charge et audit de sécurité avant la mise en production.", 1, "Architecte", "m-20", "", "Rapports de test sans point bloquant"],
      ["Rédiger la documentation d'exploitation", "Installation, supervision, sauvegardes, incidents connus (template du Cockpit).", 2, "Développeur", "m-10", "", "Documentation remise à l'exploitation"],
    ] },
    { id: "choix", nom: "Choix de la solution", emoji: "🛒", appr: "buy", taches: [
      ["Rédiger le cahier des charges", "Besoin, exigences techniques et de service, critères de choix (template du Cockpit).", 1, "Chef de projet", "k+20", "", "Cahier des charges validé par le métier et les achats"],
      ["Consulter les éditeurs", "Envoi du cahier des charges avec l'acheteur, questions-réponses.", 1, "Acheteur", "k+30", "", "Offres reçues"],
      ["Organiser les démonstrations", "Scénarios métier joués par chaque éditeur devant les utilisateurs clés.", 1, "Chef de projet", "k+40", "", "Démonstrations notées"],
      ["Remplir la grille de choix", "Notes pondérées dans Décisions & actions › Choix de la solution.", 1, "Chef de projet", "k+45", "", "Grille complète"],
      ["Faire valider la sécurité et le RGPD", "Questionnaire sécurité, localisation des données, DPA.", 1, "Chef de projet", "k+45", "", "Avis favorable de la sécurité et du DPO"],
      ["Négocier et signer le contrat et le SLA", "Prix, niveaux de service, réversibilité, avec l'acheteur et le juriste.", 1, "Acheteur", "k+55", "", "Contrat et SLA signés"],
    ] },
    { id: "param", nom: "Paramétrage", emoji: "⚙️", appr: "buy", taches: [
      ["Animer les ateliers de paramétrage", "Avec l'éditeur ou l'intégrateur : processus, règles, écrans.", 1, "Chef de projet", "k+60", "", "Choix de paramétrage validés"],
      ["Limiter les développements spécifiques", "Chaque écart à la solution standard est arbitré.", 2, "Product Owner", "k+60", "Au fil de l'eau", "Liste des spécifiques validée en copil"],
      ["Mettre en place les interfaces", "Échanges avec les autres applications (annuaire, paie, ERP…).", 1, "Fournisseur / prestataire", "m-40", "", "Interfaces testées"],
      ["Configurer les droits et le SSO", "Profils, habilitations, authentification unique.", 2, "Fournisseur / prestataire", "m-30", "", "Droits testés par profil"],
    ] },
    { id: "reprise", nom: "Reprise de données", emoji: "🗄️", appr: "buy", taches: [
      ["Identifier les données à reprendre", "Sources, volumes, historique à garder, propriétaires.", 1, "Référent métier", "k+40", "", "Périmètre de reprise validé"],
      ["Nettoyer les données sources", "Doublons, champs vides, formats.", 2, "Référent métier", "m-40", "", "Données prêtes"],
      ["Faire une reprise à blanc", "Essai complet sur un jeu réel, contrôlé par le métier.", 1, "Fournisseur / prestataire", "m-25", "", "Écarts corrigés"],
      ["Valider la reprise définitive", "Contrôles de cohérence signés par le métier.", 1, "Référent métier", "m-3", "", "PV de reprise signé"],
    ] },
    { id: "pilotage", nom: "Pilotage", emoji: "🔄", taches: [
      ["Mettre à jour le Radar à Risques", "Revoir probabilité, gravité et actions de chaque risque ouvert.", 2, "Chef de projet", "k+7", "Hebdomadaire", "Risques revus"],
      ["Préparer et animer le comité de pilotage", "Météo, avancement, décisions attendues : diapos copil du Cockpit.", 1, "Chef de projet", "k+30", "Selon la gouvernance", "Relevé de décisions diffusé"],
      ["Rédiger le flash report", "Météo, faits marquants, points d'attention, besoins.", 2, "Chef de projet", "k+7", "Hebdomadaire", "Flash envoyé"],
      ["Suivre le budget", "Prévu, engagé, consommé, reste à faire.", 2, "Chef de projet", "k+30", "Mensuel", "Budget à jour"],
      ["Tenir le registre des décisions", "Chaque décision : date, décideur, impacts.", 3, "Chef de projet", "k+7", "Au fil de l'eau", "Registre à jour"],
      ["Gérer les demandes de changement", "Analyse d'impact puis arbitrage en copil.", 2, "Chef de projet", "k+14", "Au fil de l'eau", "Demandes arbitrées"],
      ["Animer la rétrospective", "Ce qui a bien marché, ce qui est à améliorer, actions.", 3, "Scrum Master", "k+14", "Chaque sprint", "Actions d'amélioration notées"],
      ["Faire le point sur la charge de l'équipe", "Charge prévue / réalisée, disponibilités.", 3, "Chef de projet", "k+30", "Mensuel", "Charge à jour"],
    ] },
    { id: "recette", nom: "Livraison et recette", emoji: "🎯", taches: [
      ["Définir la stratégie de recette", "Qui teste quoi, quand, avec quels jeux de données.", 1, "Product Owner", "m-45", "", "Stratégie validée"],
      ["Préparer les cas de test", "Cas de test reliés aux critères d'acceptation.", 2, "Utilisateur clé", "m-30", "", "Cahier de recette prêt"],
      ["Organiser la recette avec les utilisateurs", "Planning des sessions, accès, convocations.", 1, "Product Owner", "m-20", "", "Sessions de recette tenues"],
      ["Traiter les anomalies bloquantes", "Suivi des anomalies jusqu'à correction.", 1, "Équipe projet", "m-10", "", "Aucune anomalie bloquante ouverte"],
      ["Obtenir le PV de recette", "Validation formelle par le métier.", 1, "Sponsor", "m-7", "", "PV signé"],
      ["Préparer la conduite du changement", "Communication, formation, supports utilisateurs.", 2, "Chef de projet", "m-15", "", "Utilisateurs formés"],
      ["Planifier la mise en production", "Plan de déploiement, retour arrière, Go / No-Go.", 1, "Chef de projet", "m-10", "", "Go / No-Go prononcé"],
    ] },
    { id: "cloture", nom: "Clôture", emoji: "🏁", taches: [
      ["Organiser le retour d'expérience (REX)", "Atelier « bien marché / à améliorer » : onglet RETEX du Cockpit.", 2, "Chef de projet", "f-10", "", "CR de RETEX diffusé"],
      ["Rédiger le bilan projet", "Objectifs atteints, budget, délais, écarts.", 1, "Chef de projet", "f-7", "", "Bilan présenté au comité de clôture"],
      ["Transférer à l'exploitation / au support", "Passation, documentation, contacts.", 1, "Chef de projet", "f-5", "", "Passation signée"],
      ["Archiver la documentation", "Livrables finaux rangés dans l'espace documentaire.", 3, "Chef de projet", "f-2", "", "Documentation archivée"],
      ["Clôturer formellement le projet", "Comité de clôture, libération de l'équipe.", 1, "Sponsor", "f+0", "", "Clôture prononcée"],
      ["Communiquer sur les résultats et remercier", "Message aux équipes et aux utilisateurs.", 3, "Sponsor", "f+0", "", "Message envoyé"],
    ] },
  ];
  const PRIO_BL = { clickup: { 1: "High", 2: "Normal", 3: "Low" }, jira: { 1: "High", 2: "Medium", 3: "Low" } };

  function dateBacklogType(p, ancre) {
    const [, a, s, n] = ancre.match(/^([dkmf])([+-])(\d+)$/) || [];
    if (!a) return "";
    const L = lancementsDe(p)[0]; const mep = jalonMEP(p)?.date || "";
    const base = { d: p.dateDebut, k: L?.date || (p.dateDebut ? addOuvres(p.dateDebut, 5) : ""), m: mep || p.dateFin || "", f: p.dateFin || mep || "" }[a];
    if (!base) return "";
    const d = addJ(base, s === "-" ? -n : +n);
    const j = s === "-" ? ouvreAvant(d) : ouvre(d);
    return p.dateDebut && j < p.dateDebut ? ouvre(p.dateDebut) : j; // jamais avant le début du projet
  }
  function lignesBacklogType(p, epics) {
    const qui = role => { const i = p.interlocuteurs.find(x => x.role === role); const x = i && personne(i.personneId); return x ? (x.email || x.nom) : ""; };
    return BACKLOG_TYPE.filter(e => epics.includes(e.id)).map(e => ({ e, taches: e.taches.map(([titre, desc, prio, role, ancre, rec, fin]) =>
      ({ titre, desc, prio, role, rec, fin, date: dateBacklogType(p, ancre), qui: qui(role) })) }));
  }
  function csvBacklogType(p, format, epics) {
    const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const G = lignesBacklogType(p, epics); const P = PRIO_BL[format];
    const descr = x => [x.desc, x.fin ? `Critère de fin : ${x.fin}` : "", x.rec ? `Récurrence : ${x.rec}` : "", `Rôle : ${x.role}`].filter(Boolean).join("\n");
    let rows;
    if (format === "jira") {
      rows = [["Issue Id", "Issue Type", "Summary", "Description", "Priority", "Due date", "Labels", "Parent", "Assignee"]];
      let n = 0;
      G.forEach(({ e, taches }) => {
        const eid = ++n; rows.push([eid, "Epic", e.nom, `Epic du backlog de démarrage : ${e.nom}`, "", "", "demarrage", "", ""]);
        taches.forEach(x => rows.push([++n, "Task", x.titre, descr(x), P[x.prio], x.date, ["demarrage", x.rec ? "recurrent" : ""].filter(Boolean).join(" "), eid, x.qui]));
      });
    } else {
      rows = [["Task Name", "Description", "Status", "Priority", "Due Date", "Assignee", "Tags", "Epic", "Rôle", "Récurrence", "Critère de fin"]];
      G.forEach(({ e, taches }) => taches.forEach(x => rows.push([x.titre, descr(x), "to do", P[x.prio], x.date, x.qui, [e.nom, x.rec ? "récurrent" : ""].filter(Boolean).join(","), e.nom, x.role, x.rec, x.fin])));
    }
    return "﻿" + rows.map(r => r.map(q).join(",")).join("\r\n");
  }
  function ouvrirBacklogType() {
    const p = proj(); const b = backlogDe(p);
    const st = { format: b.outil === "jira" ? "jira" : "clickup", epics: BACKLOG_TYPE.filter(e => !e.appr || (e.appr === "make" ? estMake(p) : estBuy(p))).map(e => e.id), voir: null };
    const draw = () => {
      const G = lignesBacklogType(p, st.epics); const nb = G.reduce((n, g) => n + g.taches.length, 0);
      const sansDate = G.flatMap(g => g.taches).filter(x => !x.date).length;
      openModal(`
        <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">🧱 Backlog de démarrage</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
        <div class="modal-body">
          <p class="muted" style="margin:0">Un backlog type pour ne pas partir d'une page blanche : coche les epics utiles, télécharge le CSV, puis importe-le dans ton outil. Tu adapteras ensuite les tâches là-bas.</p>
          <div class="seg2"><button class="${st.format === "clickup" ? "on" : ""}" data-f="clickup">ClickUp</button><button class="${st.format === "jira" ? "on" : ""}" data-f="jira">Jira</button></div>
          <div>${BACKLOG_TYPE.map(e => `<div><label class="type-row"><input type="checkbox" data-e="${e.id}" ${st.epics.includes(e.id) ? "checked" : ""}><span>${e.emoji} <b>${e.nom}</b>${e.appr ? ` <span class="pill soft" style="font-size:.7rem">${APPROCHES[e.appr].emoji} ${APPROCHES[e.appr].nom}</span>` : ""}</span><span class="spacer"></span><span class="link" data-v="${e.id}">${st.voir === e.id ? "Masquer" : `${e.taches.length} tâches`}</span></label>
            ${st.voir === e.id ? `<ul style="margin:0 0 8px 28px;font-size:.85rem">${lignesBacklogType(p, [e.id])[0].taches.map(x => `<li>${esc(x.titre)} <span class="muted">· ${esc(x.role)}${x.date ? ` · ${fmtJM(x.date)}` : ""}${x.rec ? ` · ${esc(x.rec)}` : ""}</span></li>`).join("")}</ul>` : ""}</div>`).join("")}</div>
          <p style="margin:0"><b>${nb}</b> tâche(s) dans ${G.length} epic(s).${sansDate ? ` <span class="muted">${sansDate} sans échéance (date de fin ou de mise en production inconnue).</span>` : ""}</p>
          <div class="aide">Échéances calculées à partir du début du projet${lancementsDe(p).length ? ", du kick-off" : ""}${jalonMEP(p) ? ", de la mise en production" : ""}${p.dateFin ? " et de la date de fin" : ""}, en jours ouvrés. Responsable = l'interlocuteur qui a ce rôle dans la fiche (son e-mail s'il est connu).<br>
            ${st.format === "jira" ? "Jira : Paramètres › Système › Importation externe › CSV. Associe « Issue Id » et « Parent » pour rattacher les tâches à leurs epics, et indique le format de date <b>yyyy-MM-dd</b>." : "ClickUp : dans ta liste, ＋ › Importer › CSV. Associe la colonne « Epic » à un champ personnalisé (ou utilise les étiquettes), et vérifie l'association de « Due Date »."}</div>
        </div>
        <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="btOk" ${nb ? "" : "disabled"}>⬇️ Télécharger le CSV</button></div></div>`);
      $$("#modal [data-f]").forEach(x => x.onclick = () => { st.format = x.dataset.f; draw(); });
      $$("#modal [data-e]").forEach(x => x.onchange = () => { st.epics = BACKLOG_TYPE.map(e => e.id).filter(id => id === x.dataset.e ? x.checked : st.epics.includes(id)); draw(); });
      $$("#modal [data-v]").forEach(x => x.onclick = ev => { ev.preventDefault(); st.voir = st.voir === x.dataset.v ? null : x.dataset.v; draw(); });
      $("#btOk").onclick = () => { telecharger(`backlog-demarrage-${nomFichier(p)}-${st.format}.csv`, csvBacklogType(p, st.format, st.epics), "text/csv;charset=utf-8"); closeModal(); toast(`🧱 ${nb} tâche(s) exportée(s) : importe le fichier dans ${st.format === "jira" ? "Jira" : "ClickUp"}`); };
    };
    draw();
  }
  document.addEventListener("click", e => { const el = e.target.closest("[data-act=bl-type]"); if (el && proj()) { e.preventDefault(); ouvrirBacklogType(); } });

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Étape 5 : Décisions & actions
  // ═══════════════════════════════════════════════════════════════
  const VUES_DEC = [{ id: "actions", nom: "Registre des actions", emoji: "✅" }, { id: "decisions", nom: "Journal des décisions", emoji: "⚖️" }, { id: "changements", nom: "Demandes de changement", emoji: "🔄" }];
  VUES_DEC.push({ id: "choix", nom: "Choix de la solution", emoji: "🧮" });
  const STATUTS_DEC = {
    attente:  { nom: "En attente", emoji: "⏳", cls: "soft" },
    validee:  { nom: "Validée", emoji: "✅", cls: "ok" },
    refusee:  { nom: "Refusée", emoji: "⛔", cls: "danger" },
    reportee: { nom: "Reportée", emoji: "↪️", cls: "warn" },
  };
  const IMPACTS = ["Planning", "Budget", "Périmètre", "Risques", "Organisation"];
  Object.assign(ui, { vueDec: "actions", actFiltre: "ouvertes", actSource: "toutes", actQui: "", decFiltre: "toutes" });

  // ─── Registre unique : actions des risques + actions issues des réunions, décisions ou libres
  function sourceAction(p, a, nums) {
    const s = a.source || {};
    if (s.type === "reunion") { const r = p.planning?.reunions.find(x => x.id === s.id); return r ? { lib: `${titreReu(r, nums)} · ${fmtJM(r.date)}`, ic: (TYPES_REU[r.type] || TYPES_REU.libre).emoji } : { lib: "Réunion supprimée", ic: "🗓️" }; }
    if (s.type === "decision") { const d = p.decisions.find(x => x.id === s.id); return { lib: d ? `Décision : ${d.titre}` : "Décision supprimée", ic: "⚖️" }; }
    if (s.type === "conduite") return { lib: `Conduite du changement · ${nomPop(p, s.id || "")}`, ic: "🌱" };
    return { lib: "Action libre", ic: "✍️" };
  }
  function actionsToutes(p) {
    const nums = p.planning ? numerosCopil(p.planning) : new Map();
    return [
      ...p.risques.flatMap(r => r.actions.map(a => ({ a, src: "risque", r, lib: `R${p.risques.indexOf(r) + 1} · ${r.titre || "Sans titre"}`, ic: "🎯" }))),
      ...p.actions.map(a => ({ a, src: a.source?.type || "libre", ...sourceAction(p, a, nums) })),
    ];
  }
  const trouverAction = (p, aid) => actionsToutes(p).find(x => x.a.id === aid);
  function supprimerAction(p, x) {
    if (x.a.auto && p.planning) { reglagesTaches(p.planning); p.planning.tachesIgnorees.push(x.a.cle); }
    if (x.r) x.r.actions = x.r.actions.filter(a => a.id !== x.a.id);
    else p.actions = p.actions.filter(a => a.id !== x.a.id);
  }
  const optionsSource = (p, sel) => {
    const nums = p.planning ? numerosCopil(p.planning) : new Map();
    const reus = (p.planning?.reunions || []).filter(r => !r.annulee && r.date <= addJ(today(), 30)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 25);
    return `<option value="libre">✍️ Action libre</option>
      ${reus.length ? `<optgroup label="Réunion">${reus.map(r => `<option value="reunion:${r.id}" ${sel === "reunion:" + r.id ? "selected" : ""}>${(TYPES_REU[r.type] || TYPES_REU.libre).emoji} ${esc(titreReu(r, nums))} · ${fmtJM(r.date)}</option>`).join("")}</optgroup>` : ""}
      ${p.decisions.length ? `<optgroup label="Décision">${p.decisions.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 25).map(d => `<option value="decision:${d.id}" ${sel === "decision:" + d.id ? "selected" : ""}>⚖️ ${esc(tronque(d.titre, 50))}</option>`).join("")}</optgroup>` : ""}
      ${p.risques.length ? `<optgroup label="Risque (action de traitement)">${p.risques.map(r => `<option value="risque:${r.id}" ${sel === "risque:" + r.id ? "selected" : ""}>🎯 R${p.risques.indexOf(r) + 1} · ${esc(tronque(r.titre || "Sans titre", 50))}</option>`).join("")}</optgroup>` : ""}`;
  };
  function ajouterAction(p, { texte, responsable = "", echeance = "", source = "libre" }) {
    const a = { id: uid(), texte, responsable, echeance, fait: false, creeLe: today() };
    const [type, id] = source.split(":");
    if (type === "risque") { const r = p.risques.find(x => x.id === id); r.actions.push(a); if (r.statut === "identifie") r.statut = "traitement"; }
    else { a.source = type === "libre" ? { type: "libre" } : { type, id }; a.notes = ""; p.actions.push(a); }
    return a;
  }

  function vueDecisionsModule() {
    const p = proj();
    return ui.vueDec === "choix" ? vueChoix(p) : ui.vueDec === "changements" ? vueChangements(p) : ui.vueDec === "decisions" ? vueJournal(p) : vueRegistre2(p);
  }

  function vueRegistre2(p) {
    const t = today();
    let all = actionsToutes(p);
    const qui = [...new Set(all.map(x => x.a.responsable).filter(Boolean))].sort();
    if (ui.actSource !== "toutes") all = all.filter(x => ui.actSource === "reunion" ? x.src === "reunion" : x.src === ui.actSource || (ui.actSource === "libre" && x.src === "libre"));
    if (ui.actQui) all = all.filter(x => x.a.responsable === ui.actQui);
    const parEch = (x, y) => (x.a.echeance || "9999").localeCompare(y.a.echeance || "9999");
    const retard = all.filter(x => !x.a.fait && x.a.echeance && x.a.echeance < t).sort(parEch);
    const semaine = all.filter(x => !x.a.fait && x.a.echeance && x.a.echeance >= t && x.a.echeance <= addJ(t, 7)).sort(parEch);
    const plusTard = all.filter(x => !x.a.fait && x.a.echeance && x.a.echeance > addJ(t, 7)).sort(parEch);
    const sans = all.filter(x => !x.a.fait && !x.a.echeance);
    const faites = all.filter(x => x.a.fait).sort((x, y) => (y.a.faitLe || "").localeCompare(x.a.faitLe || ""));
    const row = x => `
      <div class="act-row ${x.a.fait ? "done" : ""} ${!x.a.fait && x.a.echeance && x.a.echeance < t ? "late" : ""}" style="--c:${x.r ? CAT[x.r.cat].couleur : x.src === "reunion" ? "#1f4e79" : x.src === "decision" ? "#7b5ea7" : "#98a2b3"}">
        <button class="check ${x.a.fait ? "on" : ""}" data-act="dc-fait" data-id="${x.a.id}" aria-label="Marquer comme faite">${x.a.fait ? "✓" : ""}</button>
        <div class="clic" data-act="dc-edit" data-id="${x.a.id}"><div class="act-text"><b>${esc(x.a.texte) || "<i>Action sans libellé</i>"}</b></div><span class="muted" style="font-size:.8rem">${x.ic} ${esc(x.lib)}</span></div>
        <span class="muted">${x.a.responsable ? "👤 " + esc(x.a.responsable) : ""}</span>
        <span class="pill ${x.a.echeance && x.a.echeance < t && !x.a.fait ? "danger" : "soft"}">${x.a.echeance ? "📅 " + fmtDate(x.a.echeance) : "📅 —"}</span>
        <button class="x-btn" data-act="dc-suppr" data-id="${x.a.id}" title="Supprimer">✕</button>
      </div>`;
    const section = (titre, items, ouvert = true) => items.length ? `<div class="act-section"><h3>${titre} <span class="pill soft">${items.length}</span></h3>${ouvert ? items.map(row).join("") : `<details><summary class="link">Afficher</summary>${items.map(row).join("")}</details>`}</div>` : "";
    const chip = (v, nom) => `<button class="chip ${ui.actSource === v ? "on" : ""}" data-act="dc-src" data-id="${v}">${nom}</button>`;
    const total = actionsToutes(p);
    return `
      <div class="toolbar"><h2 style="margin:0">✅ Registre des actions</h2>
        <span class="muted">${total.filter(x => !x.a.fait).length} ouverte(s) · ${total.filter(x => !x.a.fait && x.a.echeance && x.a.echeance < t).length} en retard</span>
        <span class="spacer"></span><button class="btn ghost small" data-act="dc-taches" title="Mettre les actions ouvertes dans votre liste de tâches (Outlook, Rappels…)">✅ Exporter en tâches</button><button class="btn ghost small" data-act="dc-csv">📊 Export CSV</button></div>
      <div class="panel" style="margin-bottom:16px">
        <div class="row">
          <b>⚡ Nouvelle action</b>
          <input id="dcTexte" class="inp" style="flex:2;min-width:200px" placeholder="Que faut-il faire ?">
          <input id="dcQui" class="inp" list="dlPersonnes" style="flex:1;min-width:130px" placeholder="👤 Qui ?">
          <input id="dcDate" type="date" class="inp" style="width:auto">
          <select id="dcSource" class="inp" style="width:auto;max-width:260px">${optionsSource(p)}</select>
          <button class="btn green" data-act="dc-ajout">＋ Ajouter</button>
        </div>
      </div>
      <div class="row" style="margin-bottom:14px">
        <div class="chips" style="margin:0">${chip("toutes", "Toutes")}${chip("risque", "🎯 Risques")}${chip("reunion", "🗓️ Réunions")}${chip("decision", "⚖️ Décisions")}${chip("libre", "✍️ Libres")}</div>
        <span class="spacer"></span>
        ${qui.length ? `<select class="inp" id="dcFiltreQui" style="width:auto"><option value="">Tous les responsables</option>${qui.map(n => `<option ${n === ui.actQui ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>` : ""}
      </div>
      ${!all.length ? `<div class="empty"><span class="big">✅</span>Aucune action ${ui.actSource !== "toutes" || ui.actQui ? "pour ce filtre" : "pour l'instant"}.</div>` : ""}
      ${section("⏰ En retard", retard)}${section("📅 Cette semaine", semaine)}${section("🗓️ Plus tard", plusTard)}${section("🗂️ Sans échéance", sans)}${section("🏆 Terminées", faites, false)}`;
  }

  function ouvrirAction(aid) {
    const p = proj(); const x = trouverAction(p, aid); if (!x) return;
    const a = x.a; const srcVal = x.r ? "risque:" + x.r.id : a.source?.type && a.source.type !== "libre" ? `${a.source.type}:${a.source.id}` : "libre";
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">✅ Action</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="field"><label>Action *</label><input type="text" id="acTexte" value="${esc(a.texte)}" placeholder="Ex : Relancer le fournisseur sur la date de livraison"></div>
        <div id="acRedac">${blocRedaction(null, [a])}</div>
        <div class="three">
          <div class="field"><label>Responsable</label><input type="text" id="acQui" list="dlPersonnes" value="${esc(a.responsable)}"></div>
          <div class="field"><label>Échéance</label><input type="date" id="acDate" value="${esc(a.echeance)}"></div>
          <div class="field"><label>État</label><label class="row" style="padding-top:8px;cursor:pointer"><input type="checkbox" id="acFait" ${a.fait ? "checked" : ""}> Faite${a.faitLe ? ` le ${fmtJM(a.faitLe)}` : ""}</label></div>
        </div>
        <div class="field"><label>Origine</label><select id="acSource">${optionsSource(p, srcVal)}</select></div>
        ${x.r ? `<div class="field"><label>📷 Captures d'écran</label>${zoneCaptures(a)}</div>` : `<div class="field"><label>Notes</label><textarea id="acNotes" data-capt="${a.id}">${esc(a.notes || "")}</textarea>${zoneCaptures(a)}</div>`}
        <div class="muted" style="font-size:.8rem">Créée le ${fmtDate(a.creeLe)}</div>
      </div>
      <div class="modal-foot"><button class="btn danger" id="acDel">🗑️ Supprimer</button><div class="row"><button class="btn ghost" data-act="close-modal">Fermer</button><button class="btn" id="acOk">Enregistrer</button></div></div>`);
    const majAcRedac = () => { const z = $("#acRedac"); if (z) z.innerHTML = blocRedaction(null, [{ texte: $("#acTexte").value, responsable: $("#acQui").value, echeance: $("#acDate").value, fait: $("#acFait").checked }]); };
    ["#acTexte", "#acQui", "#acDate", "#acFait"].forEach(sel => { $(sel).addEventListener("input", majAcRedac); $(sel).addEventListener("change", majAcRedac); });
    $("#acOk").onclick = () => {
      const texte = $("#acTexte").value.trim(); if (!texte) { toast("✋ Décris l'action"); return; }
      const fait = $("#acFait").checked;
      if (a.auto && $("#acDate").value !== a.echeance) a.verrou = true;
      if (a.auto && texte !== a.texte) a.texteModifie = true;
      Object.assign(a, { texte, responsable: $("#acQui").value.trim(), echeance: $("#acDate").value, faitLe: fait ? (a.faitLe || today()) : "", fait });
      if (!x.r) a.notes = $("#acNotes").value;
      const ns = $("#acSource").value;
      if (ns !== srcVal) { supprimerAction(p, x); const n = ajouterAction(p, { texte: a.texte, responsable: a.responsable, echeance: a.echeance, source: ns }); Object.assign(n, { id: a.id, fait: a.fait, faitLe: a.faitLe, creeLe: a.creeLe, notes: a.notes, captures: a.captures }); }
      save(); closeModal(); toast("✅ Action enregistrée");
    };
    $("#acDel").onclick = () => { if (!confirm("Supprimer cette action ?")) return; supprimerAction(p, x); save(); closeModal(); toast("🗑️ Action supprimée"); };
  }

  // ─── Journal des décisions
  const copilsAStatuer = p => (p.planning?.reunions || []).filter(r => r.type === "copil" && !r.annulee && r.date <= today() && r.prep && lignes(r.prep.decisions).length && !r.prep.statue);
  function vueJournal(p) {
    const nums = p.planning ? numerosCopil(p.planning) : new Map();
    let L = p.decisions.slice().sort((a, b) => b.date.localeCompare(a.date) || (b.creeLe || "").localeCompare(a.creeLe || ""));
    if (ui.decFiltre !== "toutes") L = L.filter(d => d.statut === ui.decFiltre);
    const inst = d => { const r = d.instance && p.planning?.reunions.find(x => x.id === d.instance); return r ? `${(TYPES_REU[r.type] || TYPES_REU.libre).emoji} ${esc(titreReu(r, nums))}` : "Hors instance"; };
    const aStatuer = copilsAStatuer(p);
    const chip = (v, nom) => `<button class="chip ${ui.decFiltre === v ? "on" : ""}" data-act="dc-decf" data-id="${v}">${nom}</button>`;
    return `
      <div class="toolbar"><h2 style="margin:0">⚖️ Journal des décisions</h2><span class="muted">${p.decisions.length} décision(s) · ${p.decisions.filter(d => d.statut === "attente").length} en attente</span><span class="spacer"></span>
        <button class="btn ghost small" data-act="dc-csv-dec">📊 Export CSV</button><button class="btn small" data-act="dc-new-dec">＋ Décision</button></div>
      ${aStatuer.map(r => `<div class="hl-banner" style="--k:#7b5ea7"><span>🏛️ <b>${esc(titreReu(r, nums))}</b> du ${fmtDate(r.date)} : ${lignes(r.prep.decisions).length} décision(s) attendue(s) à enregistrer.</span><span class="spacer"></span><button class="btn small" data-act="dc-statuer" data-id="${r.id}">Statuer</button></div>`).join("")}
      <div class="chips">${chip("toutes", "Toutes")}${Object.entries(STATUTS_DEC).map(([k, s]) => chip(k, `${s.emoji} ${s.nom}`)).join("")}</div>
      ${L.length ? `<div class="dec-list">${L.map(d => `
        <div class="dec-card" data-act="dc-edit-dec" data-id="${d.id}">
          <div class="dec-date">${fmtDate(d.date)}</div>
          <div style="flex:1;min-width:0">
            <div class="row" style="gap:8px"><b>${esc(d.titre)}</b><span class="pill ${STATUTS_DEC[d.statut].cls}">${STATUTS_DEC[d.statut].emoji} ${STATUTS_DEC[d.statut].nom}</span></div>
            ${d.description ? `<div class="muted clamp2" style="font-size:.86rem;margin-top:2px" title="${esc(d.description)}">${esc(d.description)}</div>` : ""}
            <div class="row" style="gap:6px;margin-top:6px;font-size:.8rem">
              <span class="muted">${inst(d)}</span>${d.decideur ? `<span class="muted">· 👤 ${esc(d.decideur)}</span>` : ""}
              ${(d.impacts || []).map(i => `<span class="pill soft">${i}</span>`).join("")}
              ${(d.risques || []).map(id => p.risques.find(r => r.id === id)).filter(Boolean).map(r => `<span class="pill warn">⚠ R${p.risques.indexOf(r) + 1}</span>`).join("")}
              ${p.actions.filter(a => a.source?.type === "decision" && a.source.id === d.id).length ? `<span class="pill soft">✅ ${p.actions.filter(a => a.source?.type === "decision" && a.source.id === d.id).length} action(s)</span>` : ""}
            </div>
          </div>
        </div>`).join("")}</div>` : `<div class="empty"><span class="big">⚖️</span>${p.decisions.length ? "Aucune décision pour ce filtre." : "Aucune décision enregistrée. Les décisions attendues d'un copil peuvent être enregistrées ici une fois le copil passé."}</div>`}`;
  }

  function ouvrirDecision(id, defauts = {}) {
    const p = proj(); const nums = p.planning ? numerosCopil(p.planning) : new Map();
    const d = id ? p.decisions.find(x => x.id === id) : { id: uid(), titre: "", date: today(), statut: "validee", instance: "", decideur: "", description: "", impacts: [], risques: [], creeLe: today(), ...defauts };
    const nouveau = !id; let statut = d.statut;
    const reus = (p.planning?.reunions || []).filter(r => !r.annulee).sort((a, b) => b.date.localeCompare(a.date));
    const draw = () => {
      openModal(`
        <div class="modal-head" style="--c:#7b5ea7"><div class="row"><h2 style="margin:0">⚖️ ${nouveau ? "Nouvelle décision" : "Décision"}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
        <div class="modal-body">
          ${exemple("decision")}
          <div class="field"><label>Décision *</label><input type="text" id="deTitre" value="${esc(d.titre)}" placeholder="Ex : Report du jalon de recette au 15 mars"></div>
          <div class="seg4">${Object.entries(STATUTS_DEC).map(([k, s]) => `<button class="${statut === k ? "on" : ""}" data-st="${k}">${s.emoji} ${s.nom}</button>`).join("")}</div>
          <div class="three">
            <div class="field"><label>Date</label><input type="date" id="deDate" value="${esc(d.date)}"></div>
            <div class="field"><label>Instance</label><select id="deInst"><option value="">Hors instance</option>${reus.map(r => `<option value="${r.id}" ${r.id === d.instance ? "selected" : ""}>${(TYPES_REU[r.type] || TYPES_REU.libre).emoji} ${esc(titreReu(r, nums))} · ${fmtJM(r.date)}</option>`).join("")}</select></div>
            <div class="field"><label>Décideur</label><input type="text" id="deQui" list="dlPersonnes" value="${esc(d.decideur)}" placeholder="Qui a tranché ?"></div>
          </div>
          <div class="field"><label>Contexte / justification</label><textarea id="deDesc" data-capt="${d.id}">${esc(d.description)}</textarea>${zoneCaptures(d)}</div>
          <div class="field"><label>Impacts</label><div class="row">${IMPACTS.map(i => `<label class="row" style="gap:5px;font-weight:400;cursor:pointer"><input type="checkbox" data-imp="${i}" ${(d.impacts || []).includes(i) ? "checked" : ""}> ${i}</label>`).join("")}</div></div>
          ${p.risques.length ? `<div class="field"><label>Risques concernés</label><div class="risk-pick">${p.risques.map(r => `<label><input type="checkbox" data-dr="${r.id}" ${(d.risques || []).includes(r.id) ? "checked" : ""}><span class="crit ${niveau(crit(r))}">${crit(r)}</span><span>R${p.risques.indexOf(r) + 1} · ${esc(r.titre) || "Sans titre"}</span></label>`).join("")}</div></div>` : ""}
          <div class="field"><label>Action de suivi (facultatif)</label><div class="row" style="flex-wrap:nowrap"><input class="inp" id="deAct" placeholder="Ex : mettre à jour le planning" style="flex:2"><input class="inp" id="deActQui" list="dlPersonnes" placeholder="👤 Qui ?" style="flex:1"><input class="inp" type="date" id="deActDate" style="width:auto"></div>
            <div class="aide">Elle s'ajoutera au registre des actions, rattachée à cette décision.</div></div>
        </div>
        <div class="modal-foot">${!nouveau ? `<button class="btn danger" id="deDel">🗑️ Supprimer</button>` : "<span></span>"}<div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="deOk">Enregistrer</button></div></div>`);
      $$("#modal [data-st]").forEach(b => b.onclick = () => { statut = b.dataset.st; $$("#modal [data-st]").forEach(x => x.classList.toggle("on", x === b)); });
      $("#deOk").onclick = () => {
        const titre = $("#deTitre").value.trim(); if (!titre) { $("#deTitre").focus(); toast("✋ Décris la décision"); return; }
        Object.assign(d, { titre, statut, date: $("#deDate").value || today(), instance: $("#deInst").value, decideur: $("#deQui").value.trim(), description: $("#deDesc").value,
          impacts: $$("#modal [data-imp]").filter(c => c.checked).map(c => c.dataset.imp), risques: $$("#modal [data-dr]").filter(c => c.checked).map(c => c.dataset.dr) });
        if (nouveau) p.decisions.push(d);
        const act = $("#deAct").value.trim();
        if (act) ajouterAction(p, { texte: act, responsable: $("#deActQui").value.trim(), echeance: $("#deActDate").value, source: "decision:" + d.id });
        save(); closeModal(); toast(nouveau ? "⚖️ Décision enregistrée" : "✅ Décision mise à jour");
      };
      $("#deDel")?.addEventListener("click", () => { if (!confirm(`Supprimer la décision « ${d.titre} » ?`)) return; p.decisions = p.decisions.filter(x => x.id !== d.id); save(); closeModal(); toast("🗑️ Décision supprimée"); });
    };
    draw();
    if (nouveau) setTimeout(() => $("#deTitre")?.focus(), 30);
  }

  // Après un copil : transformer les décisions attendues en décisions du journal
  function ouvrirStatuer(rid) {
    const p = proj(); const pl = p.planning; const r = pl.reunions.find(x => x.id === rid); const nums = numerosCopil(pl);
    const L = lignes(r.prep.decisions).map(t => ({ titre: t, statut: "validee" }));
    const draw = () => {
      openModal(`
        <div class="modal-head" style="--c:#7b5ea7"><div class="row"><h2 style="margin:0">⚖️ Statuer · ${esc(titreReu(r, nums))} du ${fmtJM(r.date)}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
        <div class="modal-body">
          <p class="muted" style="margin:0">Pour chaque décision attendue, indique ce qui a été décidé. Elles seront ajoutées au journal, rattachées à ce copil.</p>
          ${L.map((x, i) => `<div class="statuer-row"><input class="inp" data-sl="${i}" value="${esc(x.titre)}"><div class="seg4 small">${Object.entries(STATUTS_DEC).map(([k, s]) => `<button class="${x.statut === k ? "on" : ""}" data-si="${i}" data-sv="${k}" title="${s.nom}">${s.emoji} ${s.nom}</button>`).join("")}</div></div>`).join("")}
          <div class="field"><label>Décideur</label><input type="text" id="stQui" list="dlPersonnes" value="${esc(nomRole(p, "Sponsor"))}" placeholder="Qui a tranché ?"></div>
        </div>
        <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Plus tard</button><button class="btn" id="stOk">Enregistrer ${L.length} décision(s)</button></div></div>`);
      $$("#modal [data-si]").forEach(b => b.onclick = () => { L.forEach((x, i) => x.titre = $(`#modal [data-sl="${i}"]`).value); L[+b.dataset.si].statut = b.dataset.sv; draw(); });
      $("#stOk").onclick = () => {
        const qui = $("#stQui").value.trim();
        L.forEach((x, i) => { const titre = $(`#modal [data-sl="${i}"]`).value.trim(); if (titre) p.decisions.push({ id: uid(), titre, statut: x.statut, date: r.date, instance: r.id, decideur: qui, description: "", impacts: [], risques: [], creeLe: today() }); });
        r.prep.statue = true; save(); closeModal(); toast("⚖️ Décisions ajoutées au journal");
      };
    };
    draw();
  }

  // Actions ouvertes → tâches : fichier pour Outlook (import CSV) ou fichier de tâches .ics (Rappels, Thunderbird…)
  function ouvrirExportTaches(p) {
    const T = actionsToutes(p).filter(x => !x.a.fait && x.a.texte);
    const gens = [...new Set(T.map(x => x.a.responsable).filter(Boolean))].sort();
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">✅ Exporter les actions en tâches</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="two">
          <div class="field"><label>Quelles actions ?</label><select id="etQui"><option value="">Toutes les actions ouvertes (${T.length})</option>${gens.map(g => `<option value="${esc(g)}">Celles de ${esc(g)} (${T.filter(x => x.a.responsable === g).length})</option>`).join("")}</select></div>
          <div class="field"><label>Échéance</label><select id="etQuand"><option value="">Toutes</option><option value="30">Dans les 30 prochains jours (et en retard)</option><option value="avec">Seulement celles qui ont une échéance</option></select></div>
        </div>
        <div class="et-choix">
          <button class="et-format" data-fmt="outlook"><b>📧 Outlook (Windows)</b><span>Un fichier CSV. Dans Outlook : Fichier › Ouvrir et exporter › Importer/Exporter › « Importer à partir d'un autre programme ou fichier » › Valeurs séparées par des virgules › dossier <b>Tâches</b>.</span></button>
          <button class="et-format" data-fmt="ics"><b>🍎 Rappels, Thunderbird, autres</b><span>Un fichier de tâches .ics : double-cliquez dessus pour l'ajouter à votre liste de tâches.</span></button>
        </div>
        <div class="aide">Rien n'est envoyé : l'appli crée un fichier, vous l'importez vous-même. Outlook ne sait pas lire les tâches d'un fichier .ics : pour Outlook, prenez le CSV.</div>
      </div>`);
    const choix = () => T.filter(x => (!$("#etQui").value || x.a.responsable === $("#etQui").value) && ($("#etQuand").value === "avec" ? !!x.a.echeance : $("#etQuand").value === "30" ? x.a.echeance && x.a.echeance <= addJ(today(), 30) : true));
    $$("#modal [data-fmt]").forEach(b => b.onclick = () => {
      const L = choix(); if (!L.length) { toast("Aucune action ne correspond"); return; }
      const nom = `taches-${(p.code || p.nom).replace(/[^\w-]+/g, "_")}-${today()}`;
      const note = x => `${p.nom} · ${x.lib}${x.a.responsable ? ` · Responsable : ${x.a.responsable}` : ""}`;
      if (b.dataset.fmt === "outlook") {
        const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`; const fr = d => d ? d.split("-").reverse().join("/") : "";
        const lignesCSV = [["Objet", "Date de début", "Date d'échéance", "Notes", "Catégories"], ...L.map(x => [x.a.texte, fr(x.a.creeLe || today()), fr(x.a.echeance), note(x), p.code || p.nom])];
        telecharger(nom + ".csv", "\ufeff" + lignesCSV.map(r => r.map(q).join(",")).join("\r\n"), "text/csv;charset=utf-8");
      } else {
        const e = s => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
        const st = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
        const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Cockpit Projet//FR", ...L.flatMap(x => ["BEGIN:VTODO", `UID:${x.a.id}@cockpit-projet`, `DTSTAMP:${st}`, `SUMMARY:${e(x.a.texte)}`, ...(x.a.echeance ? [`DUE;VALUE=DATE:${x.a.echeance.replace(/-/g, "")}`] : []), `DESCRIPTION:${e(note(x))}`, `CATEGORIES:${e(p.code || p.nom)}`, "STATUS:NEEDS-ACTION", "END:VTODO"]), "END:VCALENDAR"].join("\r\n");
        telecharger(nom + ".ics", ics, "text/calendar;charset=utf-8");
      }
      closeModal(); toast(`✅ ${L.length} tâche(s) exportée(s) : importez le fichier téléchargé`);
    });
  }
  function exporterCSVDec(p, type) {
    const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`; const nums = p.planning ? numerosCopil(p.planning) : new Map();
    let cols, rows;
    if (type === "actions") {
      cols = ["Action", "Origine", "Responsable", "Échéance", "État", "Faite le", "Créée le"];
      rows = actionsToutes(p).map(x => [x.a.texte, x.lib, x.a.responsable, x.a.echeance, x.a.fait ? "Faite" : x.a.echeance && x.a.echeance < today() ? "En retard" : "À faire", x.a.faitLe, x.a.creeLe]);
    } else {
      cols = ["Date", "Décision", "Statut", "Instance", "Décideur", "Impacts", "Risques", "Contexte"];
      rows = p.decisions.slice().sort((a, b) => a.date.localeCompare(b.date)).map(d => { const r = p.planning?.reunions.find(x => x.id === d.instance);
        return [d.date, d.titre, STATUTS_DEC[d.statut].nom, r ? titreReu(r, nums) : "Hors instance", d.decideur, (d.impacts || []).join(", "), (d.risques || []).map(id => "R" + (p.risques.findIndex(x => x.id === id) + 1)).join(", "), d.description]; });
    }
    telecharger(`${type}-${(p.code || p.nom).replace(/[^\w-]+/g, "_")}-${today()}.csv`, "﻿" + [cols.map(q).join(";"), ...rows.map(r => r.map(q).join(";"))].join("\n"), "text/csv;charset=utf-8");
    toast("📊 Export CSV téléchargé");
  }

  // ─── Événements
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !el.dataset.act.startsWith("dc-")) return;
    const { act, id } = el.dataset; const p = proj(); if (!p) return;
    switch (act) {
      case "dc-vue": ui.vueDec = id; render(); window.scrollTo(0, 0); break;
      case "dc-src": ui.actSource = id; render(); break;
      case "dc-decf": ui.decFiltre = id; render(); break;
      case "dc-ajout": {
        const texte = $("#dcTexte").value.trim(); if (!texte) { $("#dcTexte").focus(); toast("✋ Décris l'action"); return; }
        ajouterAction(p, { texte, responsable: $("#dcQui").value.trim(), echeance: $("#dcDate").value, source: $("#dcSource").value });
        save(); render(); toast("✅ Action ajoutée"); setTimeout(() => $("#dcTexte")?.focus(), 0); break;
      }
      case "dc-fait": { const x = trouverAction(p, id); x.a.fait = !x.a.fait; x.a.faitLe = x.a.fait ? today() : ""; save(); render(); if (x.a.fait) toast("💪 Action réalisée"); break; }
      case "dc-edit": ouvrirAction(id); break;
      case "dc-suppr": { const x = trouverAction(p, id); if (!confirm(`Supprimer l'action « ${x.a.texte} » ?`)) return; supprimerAction(p, x); save(); render(); break; }
      case "dc-new-dec": ouvrirDecision(null); break;
      case "dc-edit-dec": ouvrirDecision(id); break;
      case "dc-statuer": ouvrirStatuer(id); break;
      case "dc-csv": exporterCSVDec(p, "actions"); break;
      case "dc-taches": ouvrirExportTaches(p); return;
      case "dc-csv-dec": exporterCSVDec(p, "decisions"); break;
    }
  });
  document.addEventListener("change", e => { if (e.target.id === "dcFiltreQui") { ui.actQui = e.target.value; render(); } });
  document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("td-lien")) { e.preventDefault(); e.target.click(); } });
  document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "dcTexte") $("[data-act=dc-ajout]")?.click(); });

  // ═══════════════ Tâches de préparation des réunions (générées dans le registre des actions)
  const TACHES_DEFAUT = {
    copil: [["✉️ Envoyer l'invitation", -10], ["🏛️ Préparer le copil (météo, faits marquants, décisions attendues)", -5], ["📤 Envoyer le support", -1], ["📝 Envoyer le compte rendu et le relevé de décisions", 2]],
    lancement: [["✉️ Envoyer l'invitation", -10], ["🚀 Préparer le support de lancement", -3], ["📝 Envoyer le compte rendu", 2]],
    cadrage: [["✉️ Envoyer l'invitation", -10], ["🧭 Préparer le support de cadrage", -3], ["📝 Rédiger la note de cadrage", 5]],
    entretien: [["✉️ Inviter la personne interrogée", -7], ["📝 Rédiger la synthèse de l'entretien", 1]],
    cloture: [["✉️ Envoyer l'invitation", -10], ["🏁 Préparer le bilan du projet", -5], ["📝 Envoyer le compte rendu", 2]],
  };
  function reglagesTaches(pl) {
    if (!pl.taches) {
      pl.taches = { responsable: "", horizon: 45, modeles: {} };
      Object.keys(TYPES_REU).forEach(k => { pl.taches.modeles[k] = (TACHES_DEFAUT[k] || []).map(([libelle, decalage]) => ({ id: uid(), libelle, decalage, actif: true })); });
    }
    // nouveaux types de réunion : on leur donne leurs modèles de tâches
    Object.keys(TYPES_REU).forEach(k => { if (!pl.taches.modeles[k]) pl.taches.modeles[k] = (TACHES_DEFAUT[k] || []).map(([libelle, decalage]) => ({ id: uid(), libelle, decalage, actif: true })); });
    pl.tachesIgnorees = pl.tachesIgnorees || [];
    return pl.taches;
  }
  const echeanceTache = (date, dec) => dec < 0 ? ouvreAvant(addJ(date, dec)) : dec > 0 ? ouvre(addJ(date, dec)) : date;
  const quandTache = dec => dec === 0 ? "le jour J" : `J${dec > 0 ? "+" : "-"}${Math.abs(dec)}`;

  // Crée, déplace ou retire les tâches selon les réunions. Les tâches faites ou modifiées à la main ne bougent pas.
  function syncTaches(p) {
    const pl = p.planning; if (!pl?.methode) return false;
    const R = reglagesTaches(pl); const t = today(); const lim = addJ(t, R.horizon); let modif = false;
    const voulues = new Map();
    pl.reunions.filter(r => !r.annulee && r.date >= addJ(t, -7) && r.date <= lim).forEach(r => {
      (R.modeles[r.type] || []).filter(m => m.actif).forEach(m => voulues.set(`${r.id}:${m.id}`, { r, m }));
    });
    p.actions = p.actions.filter(a => {
      if (!a.auto) return true;
      const v = voulues.get(a.cle);
      if (!v) {
        // réunion annulée / supprimée ou modèle désactivé : on retire la tâche, sauf si elle est faite
        const r = pl.reunions.find(x => x.id === a.source?.id);
        if (a.fait || (r && !r.annulee && r.date > lim)) return true;
        modif = true; return false;
      }
      voulues.delete(a.cle);
      if (!a.fait && !a.verrou) { const e = echeanceTache(v.r.date, v.m.decalage); if (a.echeance !== e) { a.echeance = e; modif = true; } }
      if (!a.texteModifie && a.texte !== v.m.libelle) { a.texte = v.m.libelle; modif = true; }
      return true;
    });
    voulues.forEach(({ r, m }, cle) => {
      if (pl.tachesIgnorees.includes(cle) || echeanceTache(r.date, m.decalage) < t) return; // pas de tâche déjà en retard à sa création
      p.actions.push({ id: uid(), auto: true, cle, texte: m.libelle, responsable: R.responsable, echeance: echeanceTache(r.date, m.decalage), fait: false, creeLe: t, source: { type: "reunion", id: r.id }, notes: "" });
      modif = true;
    });
    return modif;
  }
  const tachesReunion = (p, r) => p.actions.filter(a => a.auto && a.source?.id === r.id).sort((a, b) => a.echeance.localeCompare(b.echeance));
  const puceTaches = (p, r) => {
    const T = tachesReunion(p, r); if (!T.length) return "";
    return `<div class="taches-mini">${T.map(a => `<button class="tache-chip ${a.fait ? "on" : ""} ${!a.fait && a.echeance < today() ? "late" : ""}" data-act="dc-fait" data-id="${a.id}" title="${esc(a.texte)} · ${fmtDate(a.echeance)}${a.fait ? " · faite" : ""}">${a.fait ? "✓" : "○"} ${esc(tronque(a.texte.replace(/^\S+\s/, ""), 26))} <span class="muted">${fmtJM(a.echeance)}</span></button>`).join("")}</div>`;
  };

  function vueReglagesTaches(p, pl) {
    const R = reglagesTaches(pl);
    const types = Object.entries(TYPES_REU).filter(([, T]) => !T.agile || pl.sprints.length);
    return `
      <div class="toolbar"><h2 style="margin:0">✅ Tâches de préparation</h2><span class="muted">créées automatiquement dans le registre des actions</span></div>
      <section class="panel" style="margin-bottom:16px">
        <div class="row">
          <label class="field" style="margin:0;flex:1;min-width:220px"><span class="lbl">Responsable par défaut</span><input class="inp" list="dlPersonnes" data-tr="responsable" value="${esc(R.responsable)}" placeholder="Ex : ton nom"></label>
          <label class="field" style="margin:0"><span class="lbl">Créer les tâches</span><select class="inp" data-tr="horizon" style="width:auto">${[21, 30, 45, 60, 90].map(n => `<option value="${n}" ${R.horizon === n ? "selected" : ""}>${n} jours avant la réunion</option>`).join("")}</select></label>
        </div>
        <p class="aide" style="margin:10px 0 0">Les tâches suivent la réunion si elle est déplacée et disparaissent si elle est annulée. Une tâche faite, ou dont tu changes l'échéance à la main, ne bouge plus. Une tâche supprimée n'est pas recréée, et aucune tâche n'est créée si son échéance est déjà passée.</p>
      </section>
      <div class="taches-grid">${types.map(([k, T]) => `
        <section class="panel">
          <div class="row" style="margin-bottom:6px"><h3 style="margin:0">${T.emoji} ${k === "libre" ? "Autres réunions" : T.nom}</h3><span class="spacer"></span><button class="btn ghost small" data-act="tc-ajout" data-id="${k}">＋ Tâche</button></div>
          ${(R.modeles[k] || []).length ? (R.modeles[k] || []).map(m => `
            <div class="tache-modele ${m.actif ? "" : "off"}">
              <input type="checkbox" data-tm="actif" data-type="${k}" data-id="${m.id}" ${m.actif ? "checked" : ""} title="Activer">
              <input class="inp" data-tm="libelle" data-type="${k}" data-id="${m.id}" value="${esc(m.libelle)}">
              <span class="row" style="gap:4px;flex-wrap:nowrap"><span class="muted" style="font-size:.8rem">J</span><input class="inp" type="number" data-tm="decalage" data-type="${k}" data-id="${m.id}" value="${m.decalage}" style="width:70px" title="Nombre de jours par rapport à la réunion (négatif = avant)"></span>
              <button class="x-btn" data-act="tc-suppr" data-type="${k}" data-id="${m.id}" title="Supprimer ce modèle">✕</button>
            </div>`).join("") : `<p class="muted" style="font-size:.86rem;margin:0">Aucune tâche générée pour ce type.</p>`}
        </section>`).join("")}</div>
      <p class="aide-i muted" style="font-size:.82rem;margin-top:10px">J-10 = 10 jours avant la réunion (ramené au jour ouvré précédent) · J+2 = 2 jours après.</p>`;
  }

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !el.dataset.act.startsWith("tc-")) return;
    const pl = proj()?.planning; if (!pl) return; const R = reglagesTaches(pl); const { act, id, type } = el.dataset;
    if (act === "tc-ajout") { (R.modeles[id] = R.modeles[id] || []).push({ id: uid(), libelle: "Nouvelle tâche", decalage: -3, actif: true }); }
    if (act === "tc-suppr") { if (!confirm("Supprimer ce modèle de tâche ? Les tâches déjà créées et non faites seront retirées.")) return; R.modeles[type] = R.modeles[type].filter(m => m.id !== id); }
    syncTaches(proj()); save(); render();
  });
  document.addEventListener("change", e => {
    const d = e.target.dataset || {}; const pl = proj()?.planning; if (!pl || (!d.tm && !d.tr)) return;
    const R = reglagesTaches(pl);
    if (d.tr) R[d.tr] = d.tr === "horizon" ? +e.target.value : e.target.value.trim();
    if (d.tm) { const m = R.modeles[d.type].find(x => x.id === d.id); m[d.tm] = d.tm === "actif" ? e.target.checked : d.tm === "decalage" ? Math.round(+e.target.value || 0) : e.target.value.trim(); }
    if (d.tr === "responsable") proj().actions.filter(a => a.auto && !a.fait && !a.responsable).forEach(a => a.responsable = R.responsable);
    syncTaches(proj()); save(); render(); toast("Tâches de préparation mises à jour");
  });

  // ═══════════════ « À faire aujourd'hui » : tous les projets confondus
  function aFaireAujourdhui() {
    const t = today(); let modif = false;
    const res = S.projets.map(p => {
      if (!DEMO_MODE && p.planning?.methode && syncTaches(p)) modif = true;
      const A = actionsToutes(p).filter(x => !x.a.fait && x.a.echeance && x.a.echeance <= t).sort((a, b) => a.a.echeance.localeCompare(b.a.echeance));
      const pl = p.planning?.methode ? p.planning : null; const nums = pl ? numerosCopil(pl) : new Map();
      return {
        p,
        retard: A.filter(x => x.a.echeance < t),
        jour: A.filter(x => x.a.echeance === t),
        reunions: pl ? pl.reunions.filter(r => !r.annulee && r.date === t).sort((a, b) => heureOk(a.heure).localeCompare(heureOk(b.heure))).map(r => ({ r, titre: titreReu(r, nums) })) : [],
        jalons: pl ? pl.jalons.filter(j => j.date === t && !j.atteint) : [],
        revues: p.risques.filter(r => !CLOS.has(r.statut) && r.revue && r.revue <= t),
        statuer: pl ? copilsAStatuer(p).map(r => ({ r, titre: titreReu(r, nums) })) : [],
        flash: p.flashRappel && jSem(t) === 5 && !p.flash?.[lundiDe(t)]?.envoyeLe && !((p.flashFreq || 1) > 1 && p.flash?.[addJ(lundiDe(t), -7)]?.envoyeLe) ? [1] : [],
        benef: (() => { try { return mesuresAFaire(p); } catch (_) { return []; } })(),
        renouv: (() => { try { return renouvAFaire(p); } catch (_) { return []; } })(),
        docs: (p.livrables || []).filter(d => d.echeance && d.echeance <= t && !["valide", "diffuse"].includes(d.statut)),
        crs: pl ? pl.reunions.filter(r => !r.annulee && r.date < t && r.date >= addJ(t, -60) && !realisee(r) && !TYPES_REU[r.type]?.crFacultatif).sort((a, b) => a.date.localeCompare(b.date)).map(r => ({ r, titre: titreReu(r, nums) })) : [],
        sante: (() => { try { return bilanSante(p).alertes.filter(a => a.niv === "r" && !a.aujourdhui); } catch (_) { return []; } })(),
        gng: (() => { const j = pl ? jalonMEP(p) : null; return j && !j.atteint && j.date >= t && j.date <= addJ(t, 10) && !p.gonogo?.verdict ? [j] : []; })(),
        coach: (() => { try { return coachDuJour(p); } catch (_) { return null; } })(),
        l8: (() => { try { return aFaireLot8(p); } catch (_) { return { mep: [], form: [], pres: [] }; } })(),
      };
    });
    if (modif) save();
    // « À anticiper » : ce qui n'est pas encore dû (renouvellement avant l'échéance, Go / No-Go dans les 10 jours) ; hors badge
    res.forEach(x => { x.anticiper = { renouv: x.renouv.filter(r => r.echeance > t), gng: x.gng.filter(j => j.date > t) }; x.renouv = x.renouv.filter(r => !(r.echeance > t)); x.gng = x.gng.filter(j => j.date <= t); x.nAnticiper = x.anticiper.renouv.length + x.anticiper.gng.length; });
    res.forEach(x => { x.total = x.sante.length + x.retard.length + x.jour.length + x.reunions.length + x.jalons.length + x.revues.length + x.statuer.length + x.flash.length + x.docs.length + x.gng.length + x.crs.length + x.benef.length + x.renouv.length + x.l8.mep.length + x.l8.form.length + x.l8.pres.length; });
    return res;
  }
  // 🧭 coaching du jour : la prochaine chose à faire, et les rappels de fin d'étape (ne compte pas dans le badge)
  function coachDuJour(p) {
    const t = today(); const R = p.coachReporte || {}; const tard = k => R[k] === t;
    const tl = enTimeline(p); const A = etapesActives(p);
    if (tl && rangCourant(p, A) >= A.length) return null; // projet clos
    const e = etapeCoachCourante(p); if (!e) return null;
    const pas = pasCoach(p, e).find(x => !x.fait && !tard(x.cle)) || null;
    let fin = null, passer = null;
    if (tl) {
      const C = criteresEtape(p, e); const manque = C.filter(x => !x.ok); const d = datesEtape(p, e.id);
      const i = A.findIndex(x => x.id === e.id);
      if (C.length && !manque.length && !tard("passer:" + e.id)) passer = { suiv: A[i + 1] || null };
      else if (manque.length && d.fin && diffJ(t, d.fin) <= 5 && !tard("fin:" + e.id)) fin = { j: diffJ(t, d.fin), manque, fin: d.fin };
    }
    return pas || fin || passer ? { e, pas, fin, passer } : null;
  }
  // Avant de passer à l'étape suivante (ou de clore) : ce qui manque, avec un lien vers chaque page à compléter
  let passage = null;
  function demanderPassage(p, apres) {
    const A = etapesActives(p); const c = etapeCourante(p); if (!c) return; const i = A.findIndex(x => x.id === c.id); const suiv = A[i + 1];
    const taches = pasCoach(p, c).filter(x => !x.fait); const crit = criteresEtape(p, c).filter(x => !x.ok);
    const passer = () => { passerEtapeSuivante(p); ui.essEtapeVue = null; save(); if (apres) apres(); else render(); };
    if (!taches.length && !crit.length) { passer(); return; }
    passage = { p, passer };
    const lienPas = x => !x.lien ? "" : x.lien[0] === "tpl" ? `data-k="tpl" data-id="${x.lien[1]}"` : x.lien[1] === "decisions" && x.lien[2] === "actions" ? `data-k="mine" data-m="mine" data-s="actions"` : `data-k="co" data-m="${x.lien[1]}" data-s="${x.lien[2] || ""}"`;
    const lienCrit = x => { const g = critPage(x.lib); return g ? `data-k="es" data-m="${g[1]}" data-s="${g[2]}" data-crit="${esc(x.lib)}"` : ""; };
    const ligne = (lib, attrs) => attrs ? `<button class="pe-ligne" data-act="pe-go" ${attrs}>${esIco("circle")}<span>${esc(lib)}</span>${esIco("chevR")}</button>` : `<div class="pe-ligne">${esIco("circle")}<span>${esc(lib)}</span></div>`;
    const bloc = (titre, L) => L.length ? `<h3 class="pe-titre">${titre}</h3>${L.join("")}` : "";
    openModal(`
      <div class="modal-head"><div class="row"><h2 style="margin:0">${suiv ? `Passer à « ${esc(suiv.court || suiv.nom)} » ?` : "Clore le projet ?"}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <p style="margin-top:0">${suiv ? `L'étape « ${esc(c.nom)} » n'est pas terminée. Si tu passes quand même, ce qui manque te sera rappelé dans Ma mission de l'étape suivante (« À rattraper ») et dans la santé du projet.` : `Le projet n'est pas complet. Un projet clos avec des manques laisse un bilan incomplet : ce qui manque restera signalé dans la santé du projet.`}</p>
        ${bloc(`Critères de sortie non remplis (${crit.length})`, crit.map(x => ligne(window.I18N?.translateText(x.lib) || x.lib, lienCrit(x))))}
        ${bloc(`Tâches non faites (${taches.length})`, taches.map(x => ligne(x.lib, lienPas(x))))}
      </div>
      <div class="modal-foot"><button class="btn ghost" data-act="pe-passer">${suiv ? "Passer quand même" : "Clore quand même"}</button><button class="btn" data-act="close-modal">Compléter d'abord</button></div>`);
  }
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !passage || !["pe-go", "pe-passer"].includes(el.dataset.act)) return;
    const { p, passer } = passage; passage = null;
    if (el.dataset.act === "pe-passer") { closeModal(); passer(); return; }
    const { k, m, s: sous, id } = el.dataset; closeModal();
    if (S.actif !== p.id) { S.actif = p.id; save(); } ui.ecran = "projet";
    const b = document.createElement("button");
    if (k === "tpl") { b.dataset.act = "tpl-apercu"; b.dataset.id = id; } else if (k === "co") { b.dataset.act = "co-go"; b.dataset.m = m; b.dataset.s = sous; } else { b.dataset.act = "es-go"; b.dataset.m = m; b.dataset.s = sous; if (el.dataset.crit) b.dataset.crit = el.dataset.crit; }
    document.body.appendChild(b); b.click(); b.remove();
  });
  function passerEtapeSuivante(p) {
    const A = etapesActives(p); const c = etapeCourante(p); const i = A.findIndex(x => x.id === c.id); const E = etapesDe(p);
    E.terminees[c.id] = today();
    if (A[i + 1]) { E.courante = A[i + 1].id; toast(`${A[i + 1].emoji} Étape « ${A[i + 1].nom} » démarrée`); }
    else { E.courante = c.id; toast("🏁 Projet clos : toutes les étapes sont terminées"); }
  }
  const nbAFaire = pid => { try { return aFaireAujourdhui().filter(x => !pid || x.p.id === pid).reduce((n, x) => n + x.total, 0); } catch (e) { return 0; } };
  // projet ouvert (écran projet) : « À faire aujourd'hui » et le coach se limitent à lui
  const projetOuvert = () => ui.ecran === "projet" && proj() ? proj() : null;

  // partie « 🧭 Pour avancer » d'un projet dans la fenêtre
  function blocCoachAj(p, c) {
    const t = today(); const { e, pas, fin, passer } = c;
    const att = (act, id) => `data-act="${act}" data-p="${p.id}" data-id="${esc(id)}"`;
    const tard = id => `<button class="btn ghost small" ${att("aj-coach-tard", id)} title="Masquer jusqu'à demain">⏭ Pas maintenant</button>`;
    return `<div class="aj-sous">🧭 Pour avancer · ${e.emoji} ${esc(e.nom)}</div>
      ${pas ? `<div class="aj-item aj-coach"><button class="check" ${att("aj-coach-fait", pas.cle)} aria-label="C'est fait" title="C'est fait : passer au pas suivant"></button>
        <div style="flex:1;min-width:0"><b>👉 ${esc(pas.lib)}</b><div class="muted" style="font-size:.8rem">${window.I18N?.t("dashboard.nextStep") || "Prochaine chose à faire"}, d'après le coach</div>${pqPli(pas.pourquoi)}</div>
        <div class="row" style="gap:6px;flex-wrap:nowrap">${pas.lien ? `<button class="btn ghost small" ${att("aj-coach-go", pas.lien.join("|"))}>${pas.lien[0] === "tpl" ? "🧩 Template" : "Ouvrir →"}</button>` : ""}${tard(pas.cle)}</div></div>` : ""}
      ${fin ? `<div class="aj-item aj-coach"><span class="aj-ic">🏁</span>
        <div style="flex:1;min-width:0"><div class="clic" ${att("aj-coach-etape", e.id)}><b>${fin.j < 0 ? `« ${esc(e.nom)} » a dépassé sa date de fin` : fin.j === 0 ? `« ${esc(e.nom)} » se termine aujourd'hui` : `« ${esc(e.nom)} » se termine dans ${fin.j} j`} : ${nbTxt(fin.manque.length, "critère à remplir", "critères à remplir")}</b>
          <div class="muted" style="font-size:.8rem">${fin.manque.map(x => esc(x.lib)).join(" · ")}</div></div>${pqPli(POURQUOI_AJ.finEtape)}</div>
        <span class="pill ${fin.j < 0 ? "danger" : "warn"}">${fin.j < 0 ? `${-fin.j} j de retard` : `J-${fin.j}`}</span>${tard("fin:" + e.id)}</div>` : ""}
      ${passer ? `<div class="aj-item aj-coach"><span class="aj-ic">➡️</span>
        <div style="flex:1;min-width:0"><b>Tous les critères de « ${esc(e.nom)} » sont remplis</b><div class="muted" style="font-size:.8rem">${passer.suiv ? `L'étape « ${esc(passer.suiv.nom)} » peut commencer.` : "Toutes les étapes sont terminées : le projet peut être clos."}</div></div>
        <div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn small" ${att("aj-passer", e.id)}>${passer.suiv ? `Passer à « ${esc(passer.suiv.court)} » →` : "🏁 Clore le projet"}</button>${tard("passer:" + e.id)}</div></div>` : ""}`;
  }
  // 🧭 Coach depuis le portefeuille : la prochaine chose à faire sur chaque projet
  function ouvrirCoachTous() {
    ui.ajModeCoach = true;
    const L = S.projets.map(p => { let c = null; try { c = coachDuJour(p); } catch (_) {} return { p, c }; });
    const avec = L.filter(x => x.c), sans = L.filter(x => !x.c);
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">🧭 Coach</h2><span class="muted">la prochaine chose à faire sur chaque projet</span><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        ${avec.length ? avec.map(({ p, c }) => `<section class="aj-projet"><div class="aj-head" style="--c:${p.couleur}"><span>${esc(p.emoji)}</span><b>${esc(p.nom)}</b><span class="spacer"></span><button class="btn ghost small" data-act="aj-coach-go" data-p="${p.id}" data-id="page|cockpit|coach">Ouvrir le coach →</button></div>${blocCoachAj(p, c)}</section>`).join("")
          : `<div class="empty" style="margin:0"><span class="big">🌤️</span>Le coach n'a rien de nouveau à te proposer aujourd'hui.</div>`}
        ${sans.length ? `<p class="muted" style="font-size:.82rem;margin:10px 0 0">Rien de nouveau pour : ${sans.map(x => `${esc(x.p.emoji)} ${esc(x.p.nom)}`).join(" · ")}</p>` : ""}
      </div>`);
  }
  function ouvrirAujourdhui() {
    const t = today(); ui.ajModeCoach = false; const po = ui.ajTous ? null : projetOuvert();
    const L = aFaireAujourdhui().filter(x => (!po || x.p.id === po.id) && (x.total || x.coach || x.nAnticiper));
    const portee = po ? `<span class="muted">· ${esc(po.emoji)} ${esc(po.nom)} · <span class="link" data-act="aj-tous">voir tous mes projets</span></span>`
      : ui.ajTous && projetOuvert() ? `<span class="muted">· tous les projets · <span class="link" data-act="aj-projet">seulement ce projet</span></span>` : "";
    const go = (p, k, id) => `data-act="aj-go" data-p="${p.id}" data-k="${k}" data-id="${id}"`;
    const action = (p, x) => `<div class="aj-item"><button class="check" data-act="aj-fait" data-p="${p.id}" data-id="${x.a.id}" aria-label="Marquer comme faite"></button>
      <div style="flex:1;min-width:0"><div class="clic" ${go(p, "action", x.a.id)}><b>${esc(x.a.texte)}</b><div class="muted" style="font-size:.8rem">${x.ic} ${esc(tronque(x.lib, 60))}${x.a.responsable ? ` · 👤 ${esc(x.a.responsable)}` : ""}</div></div>${pqPli(POURQUOI_AJ[x.a.echeance < t ? "retard" : "jour"])}</div>
      ${x.a.echeance < t ? `<span class="pill danger">${diffJ(x.a.echeance, t)} j de retard</span>` : `<span class="pill soft">aujourd'hui</span>`}</div>`;
    const PQK = { jalon: "jalon", mep: "mep", formation: "formation", cr: "cr", statuer: "statuer", gonogo: "gonogo", flash: "flash", benefices: "benefices", renouv: "renouv", livrable: "livrable", risque: "revue" };
    const ligne = (p, k, id, ic, txt, sous, pill = "") => `<div class="aj-item"><span class="aj-ic clic" ${go(p, k, id)}>${ic}</span><div style="flex:1;min-width:0"><div class="clic" ${go(p, k, id)}><b>${txt}</b>${sous ? `<div class="muted" style="font-size:.8rem">${sous}</div>` : ""}</div>${pqPli(k === "sante" ? esc(CONTROLES_SANTE.find(c => c.id === id)?.pourquoi || "") : POURQUOI_AJ[PQK[k]])}</div>${pill}</div>`;
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">📌 À faire aujourd'hui</h2><span class="muted">${fmtCourt(t)}</span>${portee}<span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        ${L.length ? L.map(({ p, retard, jour, reunions, jalons, revues, statuer, flash, docs, gng, crs, sante, benef, renouv, total, coach, l8, anticiper }) => `
          <section class="aj-projet">
            <div class="aj-head" style="--c:${p.couleur}"><span>${esc(p.emoji)}</span><b>${esc(p.nom)}</b>${total ? `<span class="pill danger">${total}</span>` : ""}</div>
            ${coach ? blocCoachAj(p, coach) : ""}
            ${total ? `<div class="aj-sous">🔥 Urgent</div>` : ""}
            ${reunions.map(({ r, titre }) => ligne(p, "reunion", r.id, (TYPES_REU[r.type] || TYPES_REU.libre).emoji, `${heureOk(r.heure).replace(":", "h")} · ${esc(titre)}`, r.type === "copil" ? "Copil aujourd'hui : diapos prêtes ?" : "Réunion aujourd'hui", r.type === "copil" ? `<span class="pill soft">🖼️ diapos</span>` : "")).join("")}
            ${jalons.map(j => ligne(p, "jalon", j.id, "◆", esc(j.nom), "Jalon prévu aujourd'hui : est-il atteint ?")).join("")}
            ${l8.mep.map(x => ligne(p, "mep", x.id, x.decision ? "🚦" : "🚀", `${x.heure ? heureOk(x.heure).replace(":", "h") + " · " : ""}${esc(x.lib)}`, `Plan de mise en production${x.qui ? ` · 👤 ${esc(nomInterv(mepDe(p), x.qui))}` : ""}`, x.statut === "encours" ? `<span class="pill warn">en cours</span>` : x.statut === "ko" ? `<span class="pill danger">problème</span>` : "")).join("")}
            ${l8.form.map(s => ligne(p, "formation", s.id, "🧑‍🏫", `${s.heure ? heureOk(s.heure).replace(":", "h") + " · " : ""}Formation : ${esc(s.titre)}`, `${nbTxt(s.inscrits.length, "inscrit", "inscrits")} · pense à la feuille d'émargement`)).join("")}
            ${l8.pres.map(s => ligne(p, "formation", s.id, "✍️", `Saisir les présences : ${esc(s.titre)}`, `Session du ${fmtDate(s.date)}`)).join("")}
            ${retard.map(x => action(p, x)).join("")}
            ${jour.map(x => action(p, x)).join("")}
            ${crs.map(({ r, titre }) => ligne(p, "cr", r.id, "📝", `${r.cr ? "Finaliser" : "Rédiger"} le compte rendu · ${esc(titre)}`, `Réunion du ${fmtDate(r.date)}`, `<span class="pill ${diffJ(r.date, t) > 3 ? "danger" : "warn"}">${diffJ(r.date, t)} j</span>`)).join("")}
            ${statuer.map(({ r, titre }) => ligne(p, "statuer", r.id, "⚖️", `Statuer sur les décisions du ${esc(titre)}`, `Copil du ${fmtDate(r.date)}`)).join("")}
            ${gng.map(j => ligne(p, "gonogo", j.id, "🚦", `Préparer le Go / No-Go : ${esc(j.nom)}`, `Mise en production le ${fmtDate(j.date)}`, `<span class="pill warn">J-${diffJ(t, j.date)}</span>`)).join("")}
            ${sante.map(a => ligne(p, "sante", a.id, "🩺", esc(a.constat), "Bilan de santé : à traiter", `<span class="pill danger">🔴</span>`)).join("")}
            ${flash.map(() => ligne(p, "flash", "x", "📰", "Envoyer le flash report de la semaine", "Rappel du vendredi")).join("")}
            ${benef.map(x => ligne(p, "benefices", x.k, "🎯", `Mesurer les bénéfices (M+${x.n})`, `${x.L.length} bénéfice${x.L.length > 1 ? "s" : ""} à mesurer · prévu le ${fmtDate(x.d)}`, x.d < t ? `<span class="pill ${diffJ(x.d, t) > 15 ? "danger" : "warn"}">${diffJ(x.d, t)} j</span>` : "")).join("")}
            ${renouv.map(x => { const e = etatRenouv(x); return ligne(p, "renouv", x.id, "🔁", `Renouveler : ${esc(x.libelle)}`, `${x.fournisseur ? `${esc(x.fournisseur)} · ` : ""}échéance le ${fmtDate(x.echeance)} : renouveler, renégocier ou arrêter ?`, `<span class="pill ${e.cls}">${e.k === "echu" ? "échu" : `J-${e.j}`}</span>`); }).join("")}
            ${docs.map(d => ligne(p, "livrable", d.id, "📚", esc(d.titre), `${CATS_DOC[d.cat] || ""} · ${STATUTS_DOC[d.statut]?.[0] || ""}`, d.echeance < t ? `<span class="pill danger">${diffJ(d.echeance, t)} j de retard</span>` : "")).join("")}
            ${revues.map(r => ligne(p, "risque", r.id, "🔁", `Revoir le risque R${p.risques.indexOf(r) + 1} · ${esc(r.titre)}`, `Revue prévue le ${fmtDate(r.revue)}`, r.revue < t ? `<span class="pill danger">${diffJ(r.revue, t)} j de retard</span>` : "")).join("")}
          ${anticiper.renouv.length + anticiper.gng.length ? `<div class="aj-sous aj-anticiper">🗓️ À anticiper</div>
            ${anticiper.gng.map(j => ligne(p, "gonogo", j.id, "🚦", `Préparer le Go / No-Go : ${esc(j.nom)}`, `Mise en production le ${fmtDate(j.date)}`, `<span class="pill soft">J-${diffJ(t, j.date)}</span>`)).join("")}
            ${anticiper.renouv.map(x => ligne(p, "renouv", x.id, "🔁", `Renouveler : ${esc(x.libelle)}`, `${x.fournisseur ? `${esc(x.fournisseur)} · ` : ""}échéance le ${fmtDate(x.echeance)} : renouveler, renégocier ou arrêter ?`, `<span class="pill soft">J-${diffJ(t, x.echeance)}</span>`)).join("")}` : ""}
          </section>`).join("")
        : `<div class="empty" style="margin:0"><span class="big">🌤️</span>Rien d'urgent aujourd'hui${po ? " sur ce projet" : ""}, et le coach n'a rien de nouveau à te proposer.</div>`}
      </div>
      <div class="modal-foot"><span class="muted" style="font-size:.82rem">Alertes 🔴 du bilan de santé, actions en retard ou à échéance aujourd'hui, réunions et jalons du jour, comptes rendus à rédiger (60 derniers jours), revues de risques, décisions à statuer, contrats et licences à renouveler, sur tous tes projets. 🧭 Pour avancer : la prochaine étape conseillée par le coach (hors badge)</span><button class="btn" data-act="close-modal">Fermer</button></div>`);
  }

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !["aujourdhui", "aj-tous", "aj-projet", "coach-barre", "aj-fait", "aj-go", "aj-coach-fait", "aj-coach-tard", "aj-coach-go", "aj-coach-etape", "aj-passer"].includes(el.dataset.act)) return;
    const { act, id, k } = el.dataset;
    if (act === "aujourdhui") { ui.ajTous = false; ouvrirAujourdhui(); return; }
    if (act === "aj-tous" || act === "aj-projet") { ui.ajTous = act === "aj-tous"; ouvrirAujourdhui(); return; }
    if (act === "coach-barre") {
      if (projetOuvert()) { closeModal(); allerA("projet", "cockpit"); ui.vueCk = "coach"; render(); window.scrollTo(0, 0); }
      else ouvrirCoachTous();
      return;
    }
    const p = S.projets.find(x => x.id === el.dataset.p); if (!p) return;
    if (act === "aj-fait") {
      const x = actionsToutes(p).find(y => y.a.id === id); if (!x) return;
      x.a.fait = true; x.a.faitLe = today(); save(); toast("💪 Action réalisée");
      const sc = $("#modal").scrollTop; ouvrirAujourdhui(); $("#modal").scrollTop = sc; renderProjectBar(); return;
    }
    const rouvrir = msg => { save(); if (msg) toast(msg); const sc = $("#modal").scrollTop; if (ui.ajModeCoach) ouvrirCoachTous(); else ouvrirAujourdhui(); $("#modal").scrollTop = sc; if (S.actif === p.id && ui.ecran === "projet") render(); };
    if (act === "aj-coach-fait") { (p.coach = p.coach || {})[id] = true; rouvrir("✅ C'est fait : voici la suite"); return; }
    if (act === "aj-coach-tard") { (p.coachReporte = p.coachReporte || {})[id] = today(); rouvrir("⏭ Masqué jusqu'à demain"); return; }
    if (act === "aj-passer") { const c = etapeCourante(p); if (c?.id !== id) return; demanderPassage(p, () => rouvrir()); return; }
    if (act === "aj-coach-go" || act === "aj-coach-etape") {
      S.actif = p.id; ui.ecran = "projet"; save(); closeModal();
      if (act === "aj-coach-etape") { allerA("projet", "cockpit"); ui.etapeVue = id; ui.etapePanneau = id; render(); window.scrollTo(0, 0); return; }
      const l = id.split("|");
      if (l[0] === "tpl") { allerPage("livrables", "templates"); const tp = TEMPLATES.find(x => x.id === l[1]); if (tp) apercuTemplate(p, tp); return; }
      allerPage(l[1], l[2]); if (!l[2]) render(); window.scrollTo(0, 0); return;
    }
    // aller à l'élément : on ouvre le projet, puis la fiche concernée
    S.actif = p.id; ui.ecran = "projet"; save(); closeModal();
    if (k === "action") { const x = actionsToutes(p).find(y => y.a.id === id); if (x?.r) ouvrirRisque(x.r.id); else ouvrirAction(id); }
    else if (k === "reunion") { const r = p.planning.reunions.find(y => y.id === id); if (r.type === "copil") { ui.copilSel = id; ui.vueInst = "diapos"; allerA("projet", "instances"); } else ouvrirReunion(id); }
    else if (k === "jalon") ouvrirJalon(id);
    else if (k === "cr") { ui.vueInst = "reunions"; allerA("projet", "instances"); ui.crSel = id; const r = p.planning.reunions.find(y => y.id === id); if (r) { crDe(p, r); save(); } render(); window.scrollTo(0, 0); }
    else if (k === "statuer") { ui.vueDec = "decisions"; allerA("projet", "decisions"); ouvrirStatuer(id); }
    else if (k === "risque") ouvrirRisque(id);
    else if (k === "sante") { allerA("projet", "cockpit"); ui.vueCk = "sante"; render(); }
    else if (k === "flash") { allerA("projet", "cockpit"); ui.vueCk = "flash"; ui.flashSemaine = null; render(); }
    else if (k === "livrable") { allerA("projet", "livrables"); ouvrirLivrable(id); }
    else if (k === "renouv") { if (moduleActif(p, "budget")) allerA("projet", "budget"); ouvrirRenouv(p, id); }
    else if (k === "gonogo") { allerA("projet", "planif"); ui.vuePlanif = "gonogo"; render(); }
    else if (k === "benefices") allerPage("identite", "benefices");
    else if (k === "mep") { allerA("projet", "planif"); if (p.planning?.methode) ui.vuePlanif = "mep"; render(); }
    else if (k === "formation") { ui.fmSel = id; allerA("projet", "formation"); render(); }
  });

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Comptes rendus de réunion
  // ═══════════════════════════════════════════════════════════════
  Object.assign(ui, { crSel: null, crTout: false, crAgile: false });
  function vueModuleCR() {
    const p = proj();
    return vueCR(p, p.planning || { reunions: [], sprints: [], jalons: [], phases: [] });
  }
  // Conteneur des réunions, créé si le projet n'a pas encore de planning (les réunions ajoutées à la main sont gardées à la mise en place du planning)
  function conteneurReunions(p) {
    if (!p.planning) p.planning = { methode: null, sprint: { duree: 2, jour: 1, avance: 6 }, types: typesParDefaut("agile"), phases: [], sprints: [], jalons: [], reunions: [], base: null };
    return p.planning;
  }
  function ouvrirNouveauCR() {
    const p = proj(); const h = new Date(); const heure = `${String(h.getHours()).padStart(2, "0")}:00`;
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">📝 Nouvelle réunion</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="field"><label>Réunion *</label><input type="text" id="ncTitre" placeholder="Ex : Point d'urgence fournisseur, atelier métier…"></div>
        <div class="field"><label>Type</label><select id="ncType">${Object.entries(TYPES_REU).filter(([, T]) => !T.agile).map(([k, T]) => `<option value="${k}" ${k === "libre" ? "selected" : ""}>${T.emoji} ${k === "libre" ? "Autre réunion" : T.nom}</option>`).join("")}</select></div>
        <div class="three">
          <div class="field"><label>Date</label><input type="date" id="ncDate" value="${today()}"></div>
          <div class="field"><label>Heure</label><input type="text" id="ncHeure" value="${heure}"></div>
          <div class="field"><label>Durée (min)</label><input type="text" id="ncDuree" value="60"></div>
        </div>
        <div class="field"><label>Lieu</label><input type="text" id="ncLieu" placeholder="Salle, visio…"></div>
        <div class="aide">Passée ou à venir : tu pourras la préparer, puis en rédiger le compte rendu. Elle apparaît aussi dans le planning du projet.</div>
      </div>
      <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="ncOk">Créer la réunion</button></div></div>`);
    setTimeout(() => $("#ncTitre")?.focus(), 30);
    $("#ncOk").onclick = () => {
      const titre = $("#ncTitre").value.trim(); if (!titre) { $("#ncTitre").focus(); toast("✋ Donne un nom à la réunion"); return; }
      const date = $("#ncDate").value || today();
      const pl = conteneurReunions(p);
      const r = { id: uid(), auto: false, horsPlanning: true, type: $("#ncType").value, date, dateInitiale: date, heure: heureOk($("#ncHeure").value), duree: +$("#ncDuree").value || 60, titre, notes: "", annulee: false, verrou: false };
      if ($("#ncLieu").value.trim()) r.lieu = $("#ncLieu").value.trim();
      pl.reunions.push(r); crDe(p, r); ui.crSel = r.id;
      save(); closeModal(); toast("📝 Réunion créée");
    };
  }

  function crDe(p, r) {
    if (!r.cr) {
      const inv = r.participants || participantsDefaut(p, r);
      const pts = ordreDuJour(p, r).map(x => ({ id: uid(), titre: x.titre, notes: "" }));
      r.cr = { presence: Object.fromEntries(inv.map(id => [id, "present"])), autres: "", points: pts.length ? pts : [{ id: uid(), titre: "Points abordés", notes: "" }], creeLe: today(), diffuseLe: "" };
    }
    return r.cr;
  }
  const decisionsReu = (p, r) => p.decisions.filter(d => d.instance === r.id);
  const actionsReu = (p, r) => p.actions.filter(a => !a.auto && a.source?.type === "reunion" && a.source.id === r.id);
  const realisee = r => !!r.cr?.diffuseLe;
  const statutCR = r => realisee(r) ? ["Réalisée", "ok"] : r.date > today() ? (r.prepareeLe ? ["Prête", "ok"] : r.cr ? ["Préparation en cours", "soft"] : ["À préparer", "soft"]) : TYPES_REU[r.type]?.crFacultatif ? (r.cr ? ["CR en cours (facultatif)", "soft"] : ["Passée · CR facultatif", "soft"]) : (r.cr ? ["CR à finaliser", "warn"] : ["CR à rédiger", "warn"]);
  const reunionSuivante = (pl, r) => pl.reunions.filter(x => !x.annulee && x.type === r.type && x.date > r.date).sort((a, b) => a.date.localeCompare(b.date))[0];

  function crTexte(p, r) {
    const pl = p.planning; const nums = numerosCopil(pl); const cr = crDe(p, r);
    const qui = st => p.interlocuteurs.filter(i => cr.presence[i.id] === st).map(i => `${personne(i.personneId)?.nom || "?"} (${i.role})`);
    const D = decisionsReu(p, r); const A = actionsReu(p, r); const suiv = reunionSuivante(pl, r);
    const L = [`${realisee(r) || r.date <= today() ? "COMPTE RENDU" : "PRÉPARATION"} — ${titreReu(r, nums)} — ${fmtDate(r.date)}`, `Projet : ${p.nom}${p.code ? " (" + p.code + ")" : ""}`, ""];
    L.push(`Date : ${fmtLong(r.date)}${r.heure ? ` à ${heureOk(r.heure).replace(":", "h")}` : ""}`, `Lieu : ${r.lieu || "—"}`);
    L.push(`Présents : ${[...qui("present"), ...lignes(cr.autres.replace(/,/g, "\n"))].join(", ") || "—"}`);
    if (qui("excuse").length) L.push(`Excusés : ${qui("excuse").join(", ")}`);
    L.push("", "POINTS ABORDÉS");
    cr.points.forEach((x, i) => { L.push(`${i + 1}. ${x.titre}`); lignes(x.notes).forEach(n => L.push(`   ${n}`)); if (x.captures?.length) L.push(`   📷 ${x.captures.length} capture(s) d'écran (dans le CR imprimé)`); });
    L.push("", "DÉCISIONS");
    D.length ? D.forEach(d => L.push(`- [${STATUTS_DEC[d.statut].nom}] ${d.titre}${d.decideur ? " (" + d.decideur + ")" : ""}`)) : L.push("- Aucune décision");
    L.push("", "ACTIONS");
    A.length ? A.forEach(a => L.push(`- ${a.texte} — ${a.responsable || "à attribuer"} — ${a.echeance ? fmtDate(a.echeance) : "sans échéance"}${a.fait ? " (faite)" : ""}`)) : L.push("- Aucune action");
    if (suiv) L.push("", `Prochaine réunion : ${titreReu(suiv, nums)} le ${fmtDate(suiv.date)} à ${heureOk(suiv.heure).replace(":", "h")}`);
    return L.join("\n");
  }

  // Même compte rendu, en Markdown pour une tâche ou un doc ClickUp (titres, gras, cases à cocher pour les actions)
  function crTexteClickUp(p, r) {
    const pl = p.planning; const nums = numerosCopil(pl); const cr = crDe(p, r);
    const qui = st => p.interlocuteurs.filter(i => cr.presence[i.id] === st).map(i => `${personne(i.personneId)?.nom || "?"} (${i.role})`);
    const D = decisionsReu(p, r); const A = actionsReu(p, r); const suiv = reunionSuivante(pl, r);
    const L = [`## ${realisee(r) || r.date <= today() ? "Compte rendu" : "Préparation"} · ${titreReu(r, nums)}`, "",
      `**Projet :** ${p.nom}${p.code ? " (" + p.code + ")" : ""}`,
      `**Date :** ${fmtLong(r.date)}${r.heure ? ` à ${heureOk(r.heure).replace(":", "h")}` : ""}`,
      `**Lieu :** ${r.lieu || "—"}`,
      `**Présents :** ${[...qui("present"), ...lignes(cr.autres.replace(/,/g, "\n"))].join(", ") || "—"}`];
    if (qui("excuse").length) L.push(`**Excusés :** ${qui("excuse").join(", ")}`);
    L.push("", "### Points abordés");
    cr.points.forEach((x, i) => { L.push(`${i + 1}. **${x.titre}**`); lignes(x.notes).forEach(n => L.push(`    - ${n}`)); });
    L.push("", "### Décisions");
    D.length ? D.forEach(d => L.push(`- **${STATUTS_DEC[d.statut].nom}** : ${d.titre}${d.decideur ? " (" + d.decideur + ")" : ""}`)) : L.push("- Aucune décision");
    L.push("", "### Actions");
    A.length ? A.forEach(a => L.push(`- [${a.fait ? "x" : " "}] ${a.texte} · **${a.responsable || "à attribuer"}** · ${a.echeance ? fmtDate(a.echeance) : "sans échéance"}`)) : L.push("- Aucune action");
    if (suiv) L.push("", `**Prochaine réunion :** ${titreReu(suiv, nums)} le ${fmtDate(suiv.date)} à ${heureOk(suiv.heure).replace(":", "h")}`);
    return L.join("\n");
  }

  function vueCR(p, pl) {
    const r = ui.crSel && pl.reunions.find(x => x.id === ui.crSel);
    if (r) return vueEditeurCR(p, pl, r);
    const t = today(); const nums = numerosCopil(pl);
    const garder = x => !x.annulee && (ui.crAgile || !TYPES_REU[x.type]?.agile || x.cr);
    const avenir = pl.reunions.filter(x => garder(x) && !realisee(x) && x.date > t && x.date <= addJ(t, 45)).sort((a, b) => a.date.localeCompare(b.date));
    const passees = pl.reunions.filter(x => garder(x) && (x.date <= t || realisee(x)) && (ui.crTout || x.date >= addJ(t, -60))).sort((a, b) => b.date.localeCompare(a.date));
    const carte = r => { const [lib, cls] = statutCR(r); const T = TYPES_REU[r.type] || TYPES_REU.libre; return `
        <div class="inst-card clic" data-act="cr-ouvrir" data-id="${r.id}">
          <span class="date-chip">${fmtCourt(r.date)}<br>${heureOk(r.heure).replace(":", "h")}</span>
          <div style="flex:1;min-width:0"><b>${T.emoji} ${esc(titreReu(r, nums))}</b>
            <div class="muted" style="font-size:.8rem">${r.cr ? `${r.cr.points.filter(x => x.notes.trim()).length}/${r.cr.points.length} point(s) renseigné(s) · ` : ""}${decisionsReu(p, r).length} décision(s) · ${actionsReu(p, r).length} action(s)</div></div>
          <span class="pill ${cls}">${lib}</span>
          ${pl.methode ? `<button class="btn ghost small icon" data-act="in-ics" data-id="${r.id}" title="Invitation pour Outlook (.ics)">📅</button>` : ""}
          ${r.type === "lancement" && !realisee(r) ? `<button class="btn small" data-act="ko-ouvrir" data-id="${r.id}" title="Liste de contrôle, ordre du jour et diapos du kick-off">🚀 Préparer le kick-off</button>` : ""}
          ${r.type === "copil" && pl.methode && r.date > t && !realisee(r) ? `<button class="btn small" data-act="in-prep" data-id="${r.id}" title="Ordre du jour du copil : météo, faits marquants, décisions attendues, diapos. La fiche de la réunion (participants, compte rendu) s'ouvre en cliquant sur la carte.">🏛️ Définir l'ordre du jour</button>`
            : `<button class="btn ${r.cr ? "ghost" : ""} small">${r.cr ? "Ouvrir" : r.date > t ? "Préparer" : "Rédiger le CR"}</button>`}
        </div>`; };
    return `
      <div class="toolbar"><h2 style="margin:0">📝 Réunions & comptes rendus</h2><span class="muted">préparer, puis rédiger le compte rendu</span><span class="spacer"></span>
        ${pl.sprints.length ? `<label class="row" style="font-size:.88rem;cursor:pointer"><input type="checkbox" data-act="cr-agile" ${ui.crAgile ? "checked" : ""}> Cérémonies agiles</label>` : ""}
        <label class="row" style="font-size:.88rem;cursor:pointer"><input type="checkbox" data-act="cr-tout" ${ui.crTout ? "checked" : ""}> Tout l'historique</label>
        ${pl.methode ? `<button class="btn ghost small" data-act="in-export">📅 Exporter vers Outlook</button>` : ""}
        <button class="btn small" data-act="cr-nouveau">＋ Réunion</button></div>
      <h3 style="margin:6px 0 8px">📅 À venir <span class="muted" style="font-weight:400;font-size:.85rem">· 45 prochains jours</span></h3>
      ${avenir.length ? `<div class="inst-list">${avenir.map(carte).join("")}</div>` : `<p class="muted">Aucune réunion à venir. <span class="link" data-act="cr-nouveau">Ajouter une réunion</span></p>`}
      <h3 style="margin:22px 0 8px">🗂️ Passées <span class="muted" style="font-weight:400;font-size:.85rem">· ${ui.crTout ? "tout l'historique" : "60 derniers jours"}</span></h3>
      ${passees.length ? `<div class="inst-list">${passees.map(carte).join("")}</div>` : `<p class="muted">Aucune réunion passée sur cette période.</p>`}`;
  }

  // État d'une réunion : un indicateur (pas des boutons) + une seule action, nommée par ce qu'elle fait
  function barreEtatReu(r) {
    const futur = r.date > today(); const rang = realisee(r) ? 2 : r.prepareeLe ? 1 : 0;
    const libs = [rang > 0 ? "Préparation" : futur ? (r.cr ? "En préparation" : "À préparer") : TYPES_REU[r.type]?.crFacultatif ? "Réunion passée · CR facultatif" : "Réunion passée · CR à rédiger", "Prête", "Réalisée"];
    const sous = [futur ? "ordre du jour, participants" : `le ${fmtJM(r.date)}`, r.prepareeLe ? `le ${fmtJM(r.prepareeLe)}` : "préparation terminée", realisee(r) ? `CR prêt le ${fmtJM(r.cr.diffuseLe)}` : "compte rendu prêt à envoyer"];
    const pas = libs.map((l, i) => {
      const etat = i < rang ? "fait" : i === rang ? "cours" : (i === 1 && !futur && !r.prepareeLe) ? "saute" : "suite";
      return `<div class="re-pas ${etat}"><span class="re-rond">${i < rang ? "✓" : i + 1}</span><span><b>${l}</b><small>${etat === "cours" ? "◀ état actuel · " : ""}${etat === "saute" ? "non utilisé" : sous[i]}</small></span></div>`;
    }).join(`<span class="re-trait" aria-hidden="true"></span>`);
    let action = "", retour = "";
    if (rang === 0 && futur) action = `<button class="btn small" data-act="cr-preparee" data-id="${r.id}">✓ Préparation terminée : marquer comme prête</button>`;
    if (rang < 2 && !futur) action = `<button class="btn small" data-act="cr-diffuse" data-id="${r.id}">✓ Réunion faite, CR prêt : marquer comme réalisée</button>`;
    if (rang === 1 && futur) action = `<span class="muted" style="font-size:.84rem">Prochaine étape après la réunion du ${fmtJM(r.date)} : « Réalisée ».</span>`;
    if (rang === 1) retour = `<span class="link" data-act="cr-preparee" data-id="${r.id}">↩︎ Pas encore prête</span>`;
    if (rang === 2) retour = `<span class="link" data-act="cr-diffuse" data-id="${r.id}">↩︎ Repasser en préparation</span>`;
    return `<div class="reu-etat" role="group" aria-label="État de la réunion"><span class="re-titre">État de la réunion</span><div class="re-pistes">${pas}</div><div class="re-actions">${action}${retour}</div></div>`;
  }
  function vueEditeurCR(p, pl, r) {
    const nums = numerosCopil(pl); const cr = crDe(p, r); const T = TYPES_REU[r.type] || TYPES_REU.libre;
    const D = decisionsReu(p, r); const A = actionsReu(p, r); const suiv = reunionSuivante(pl, r);
    const attendues = r.type === "copil" && r.prep && !r.prep.statue ? lignes(r.prep.decisions) : [];
    const pres = (i, v, lib) => `<button class="${cr.presence[i.id] === v ? "on" : ""}" data-act="cr-pres" data-id="${i.id}" data-v="${v}">${lib}</button>`;
    return `
      <div class="toolbar cr-tools">
        <button class="btn ghost small" data-act="cr-retour">← Comptes rendus</button>
        <h2 style="margin:0">${T.emoji} ${esc(titreReu(r, nums))}</h2>
        <label class="cr-date">${realisee(r) ? "Réalisée le" : "Prévue le"} <input type="date" class="inp" data-crd="date" value="${esc(r.date)}" title="Changer la date pour replanifier la réunion"> à <input class="inp" data-crd="heure" value="${heureOk(r.heure)}" style="width:72px"></label>
        <label class="cr-date">Lieu <input class="inp" data-crd="lieu" value="${esc(r.lieu || "")}" placeholder="Salle, visio…" style="width:170px"></label>
        ${r.dateInitiale && r.dateInitiale !== r.date ? `<span class="muted" style="font-size:.8rem">prévue le ${fmtJM(r.dateInitiale)}</span>` : ""}
        <span class="spacer"></span>
        <button class="btn ghost small" data-act="cr-copier" data-id="${r.id}" title="Texte simple, à coller dans un mail ou Teams">📋 Copier pour mail</button>
        <button class="btn ghost small" data-act="cr-clickup" data-id="${r.id}" title="Titres, gras et actions en cases à cocher, à coller dans une tâche ou un doc ClickUp">📋 Copier pour ClickUp</button>
        <button class="btn ghost small" data-act="cr-mail" data-id="${r.id}" title="Ouvre ta messagerie avec le compte rendu (rien n'est envoyé automatiquement)">✉️ Messagerie</button>
        <button class="btn ghost small" data-act="cr-imprimer" data-id="${r.id}">🖨️ Imprimer / PDF</button>
        <button class="btn ghost small" data-act="cr-enregistrer">💾 Enregistrer</button>
        ${!r.auto ? `<button class="x-btn" data-act="cr-suppr-reu" data-id="${r.id}" title="Supprimer cette réunion et son compte rendu">🗑️</button>` : ""}
      </div>
      ${barreEtatReu(r)}
      <div class="prep-grid">
        <div style="display:grid;gap:16px;align-content:start">
          <section class="panel" data-pli="participants"><h3>👥 Participants</h3>
            ${p.interlocuteurs.length ? p.interlocuteurs.map(i => `<div class="cr-pres"><span>${esc(personne(i.personneId)?.nom || "?")} <span class="muted" style="font-size:.8rem">· ${esc(i.role)}</span></span><div class="seg3">${pres(i, "present", "Présent")}${pres(i, "excuse", "Excusé")}${pres(i, "", "—")}</div></div>`).join("") : `<p class="muted">Aucun interlocuteur dans la fiche d'identité.</p>`}
            <div class="field" style="margin-top:10px"><label>Autres participants</label><input class="inp" data-cr="autres" value="${esc(cr.autres)}" placeholder="Noms séparés par des virgules"></div>
          </section>
          <section class="panel"><div class="row" style="margin-bottom:8px"><h3 style="margin:0">🗒️ ${realisee(r) || r.date <= today() ? "Points abordés" : "Points à aborder"}</h3><span class="spacer"></span><button class="btn ghost small" data-act="cr-point">＋ Point</button></div>
            ${cr.points.map((x, i) => `<div class="cr-point">
              <div class="row" style="flex-wrap:nowrap"><b class="muted">${i + 1}.</b><input class="inp" data-crp="${x.id}" data-f="titre" value="${esc(x.titre)}"><button class="x-btn" data-act="cr-point-suppr" data-id="${x.id}" title="Retirer ce point">✕</button></div>
              <textarea class="inp" rows="3" data-crp="${x.id}" data-f="notes" data-capt="${x.id}" placeholder="Ce qui a été dit, échangé… (colle une capture d'écran avec ⌘ V)">${esc(x.notes)}</textarea>${zoneCaptures(x)}</div>`).join("")}
          </section>
        </div>
        <div style="display:grid;gap:16px;align-content:start">
          <section class="panel"><h3>⚖️ Décisions</h3>
            ${attendues.length ? `<div class="hl-banner" style="--k:#7b5ea7;margin-bottom:10px"><span>${attendues.length} décision(s) attendue(s) préparée(s) pour ce copil.</span><span class="spacer"></span><button class="btn small" data-act="cr-import" data-id="${r.id}">Importer</button></div>` : ""}
            ${D.map(d => `<div class="cr-dec"><div class="clic" style="flex:1;min-width:0" data-act="dc-edit-dec" data-id="${d.id}"><b>${esc(d.titre)}</b>${d.decideur ? `<div class="muted" style="font-size:.78rem">👤 ${esc(d.decideur)}</div>` : ""}</div>
              <div class="seg4 small">${Object.entries(STATUTS_DEC).map(([k, s]) => `<button class="${d.statut === k ? "on" : ""}" data-act="cr-dec-st" data-id="${d.id}" data-v="${k}" title="${s.nom}">${s.emoji}</button>`).join("")}</div></div>`).join("") || `<p class="muted" style="margin:0 0 8px">Aucune décision pour l'instant.</p>`}
            <div class="row" style="flex-wrap:nowrap;margin-top:8px"><input class="inp" id="crDec" placeholder="Nouvelle décision…"><select class="inp" id="crDecSt" style="width:auto">${Object.entries(STATUTS_DEC).map(([k, s]) => `<option value="${k}" ${k === "validee" ? "selected" : ""}>${s.emoji} ${s.nom}</option>`).join("")}</select><button class="btn small" data-act="cr-dec-ajout" data-id="${r.id}">＋</button></div>
            <div class="aide">Ajoutées au journal des décisions, rattachées à cette réunion.</div>
          </section>
          <section class="panel"><h3>✅ Actions</h3>
            ${A.map(a => `<div class="cr-act"><button class="check ${a.fait ? "on" : ""}" data-act="dc-fait" data-id="${a.id}">${a.fait ? "✓" : ""}</button><div class="clic" style="flex:1;min-width:0" data-act="dc-edit" data-id="${a.id}"><b>${esc(a.texte)}</b><div class="muted" style="font-size:.78rem">${a.responsable ? "👤 " + esc(a.responsable) : "à attribuer"} · ${a.echeance ? fmtDate(a.echeance) : "sans échéance"}</div></div></div>`).join("") || `<p class="muted" style="margin:0 0 8px">Aucune action pour l'instant.</p>`}
            <div class="row" style="flex-wrap:nowrap;margin-top:8px"><input class="inp" id="crAct" placeholder="Nouvelle action…" style="flex:2"><input class="inp" id="crActQui" list="dlPersonnes" placeholder="👤 Qui ?" style="flex:1"><input class="inp" type="date" id="crActDate" style="width:auto"><button class="btn small green" data-act="cr-act-ajout" data-id="${r.id}">＋</button></div>
            <div class="aide">Ajoutées au registre des actions, rattachées à cette réunion.</div>
          </section>
          <section class="panel"><h3>➡️ Prochaine réunion</h3><p style="margin:0">${suiv ? `${esc(titreReu(suiv, nums))} · <b>${fmtDate(suiv.date)}</b> à ${heureOk(suiv.heure).replace(":", "h")}` : `<span class="muted">Aucune réunion du même type planifiée.</span>`}</p></section>
        </div>
      </div>`;
  }

  // CR imprimé : en-tête, points abordés (avec leurs captures), puis les décisions et les actions en tableaux
  async function imprimerCR(p, r) {
    const pl = p.planning; const nums = numerosCopil(pl); const cr = crDe(p, r);
    const w = window.open("", "_blank");
    if (!w) { toast("Autorise les fenêtres pop-up pour imprimer"); return; }
    const qui = st => p.interlocuteurs.filter(i => cr.presence[i.id] === st).map(i => `${personne(i.personneId)?.nom || "?"} (${i.role})`);
    const presents = [...qui("present"), ...lignes(cr.autres.replace(/,/g, "\n"))];
    const D = decisionsReu(p, r); const A = actionsReu(p, r); const suiv = reunionSuivante(pl, r);
    const kv = (k, v) => v ? `<tr><th>${k}</th><td>${v}</td></tr>` : "";
    let pts = "";
    for (const [i, x] of cr.points.entries()) {
      const urls = []; for (const c of x.captures || []) { try { urls.push(await urlCapture(c.fichier)); } catch (e) {} }
      pts += `<div class="pt"><h3>${i + 1}. ${esc(x.titre)}</h3>${lignes(x.notes).map(n => `<p>${lienifier(esc(n))}</p>`).join("") || `<p class="vide">—</p>`}${urls.map(u => `<img src="${u}">`).join("")}</div>`;
    }
    const titre = `${realisee(r) || r.date <= today() ? "Compte rendu" : "Préparation"} · ${titreReu(r, nums)}`;
    w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>CR ${esc(titreReu(r, nums))} ${r.date}</title>
      <style>body{font-family:Inter,Arial,sans-serif;max-width:760px;margin:36px auto;color:#1c2434;line-height:1.5;font-size:13.5px}
      h1{font-size:20px;color:#1f4e79;margin:0 0 2px}.sous{color:#5b6475;margin:0 0 14px}
      h2{font-size:14.5px;color:#1f4e79;border-bottom:2px solid #1f4e79;padding-bottom:4px;margin:22px 0 8px;text-transform:uppercase;letter-spacing:.03em}
      h3{font-size:13.5px;margin:12px 0 4px}p{margin:2px 0}.vide{color:#9aa3ad}.pt{page-break-inside:avoid}
      table{border-collapse:collapse;width:100%;margin:4px 0}th,td{border:1px solid #c8d0db;padding:6px 8px;text-align:left;vertical-align:top}
      thead th{background:#e8eef6;color:#1f4e79;font-size:12px}table.kv th{width:22%;background:#f5f7fa;color:#5b6475;font-weight:600}
      .fait{color:#2e7d4f;font-weight:600}.st{font-weight:600}img{max-width:100%;border:1px solid #d0d5dd;border-radius:6px;margin:6px 0 10px;page-break-inside:avoid}
      @page{size:A4;margin:15mm}</style></head>
      <body><h1>${esc(titre)}</h1><p class="sous">${esc(p.nom)}${p.code ? ` (${esc(p.code)})` : ""}</p>
      <table class="kv">${kv("Date", `${fmtLong(r.date)}${r.heure ? ` à ${heureOk(r.heure).replace(":", "h")}` : ""}`)}${kv("Lieu", esc(r.lieu || "—"))}${kv("Présents", esc(presents.join(", ")) || "—")}${kv("Excusés", esc(qui("excuse").join(", ")))}</table>
      <h2>Points abordés</h2>${pts || `<p class="vide">Aucun point.</p>`}
      <h2>Décisions</h2>${D.length ? `<table><thead><tr><th>Décision</th><th style="width:22%">Décideur</th><th style="width:14%">Statut</th></tr></thead><tbody>${D.map(d => `<tr><td>${esc(d.titre)}</td><td>${esc(d.decideur || "")}</td><td class="st">${esc(STATUTS_DEC[d.statut]?.nom || "")}</td></tr>`).join("")}</tbody></table>` : `<p class="vide">Aucune décision.</p>`}
      <h2>Actions</h2>${A.length ? `<table><thead><tr><th>Action</th><th style="width:22%">Qui</th><th style="width:16%">Échéance</th><th style="width:10%">État</th></tr></thead><tbody>${A.map(a => `<tr><td>${esc(a.texte)}</td><td>${esc(a.responsable || "à attribuer")}</td><td>${a.echeance ? fmtDate(a.echeance) : "—"}</td><td>${a.fait ? `<span class="fait">Faite</span>` : "À faire"}</td></tr>`).join("")}</tbody></table>` : `<p class="vide">Aucune action.</p>`}
      ${suiv ? `<h2>Prochaine réunion</h2><p>${esc(titreReu(suiv, nums))} le ${fmtDate(suiv.date)} à ${heureOk(suiv.heure).replace(":", "h")}</p>` : ""}
      <script>window.onload=()=>window.print()<\/script></body></html>`);
    w.document.close();
  }

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    if (el.dataset.act === "cr-nouveau") { ouvrirNouveauCR(); return; }
    if (el.dataset.act === "cr-suppr-reu") {
      const p = proj(); const pl = p.planning; const r = pl.reunions.find(x => x.id === el.dataset.id);
      if (!confirm(`Supprimer la réunion « ${r.titre} » et son compte rendu ? Les décisions et actions déjà enregistrées sont conservées.`)) return;
      pl.reunions = pl.reunions.filter(x => x.id !== r.id); ui.crSel = null; save(); render(); toast("🗑️ Réunion supprimée"); return;
    }
  });
  document.addEventListener("change", e => {
    const k = e.target.dataset?.crd; if (!k) return;
    const p = proj(); const r = p?.planning?.reunions.find(x => x.id === ui.crSel); if (!r) return;
    if (k === "date") { const v = e.target.value; if (!v) return; if (r.auto && v !== r.date) r.verrou = true; r.date = v; }
    else if (k === "lieu") r.lieu = e.target.value.trim();
    else r.heure = heureOk(e.target.value);
    save(); render(); toast(k === "date" ? "📅 Date de réalisation mise à jour" : k === "lieu" ? "Lieu enregistré" : "Heure mise à jour");
  });
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !el.dataset.act.startsWith("cr-")) return;
    const p = proj(); const pl = p?.planning; if (!pl) return;
    const { act, id } = el.dataset; const r = pl.reunions.find(x => x.id === (id && pl.reunions.some(y => y.id === id) ? id : ui.crSel));
    switch (act) {
      case "cr-ouvrir": ui.crSel = id; if (ui.module === "instances") ui.vueInst = "reunions"; crDe(p, r); save(); render(); window.scrollTo(0, 0); return;
      case "cr-retour": ui.crSel = null; render(); return;
      case "cr-tout": ui.crTout = el.checked; render(); return;
      case "cr-agile": ui.crAgile = el.checked; render(); return;
      case "cr-pres": crDe(p, r).presence[id] = el.dataset.v; break;
      case "cr-point": crDe(p, r).points.push({ id: uid(), titre: "Nouveau point", notes: "" }); break;
      case "cr-point-suppr": { const c = crDe(p, r); c.points = c.points.filter(x => x.id !== id); break; }
      case "cr-import":
        lignes(r.prep.decisions).forEach(t => p.decisions.push({ id: uid(), titre: t, statut: "attente", date: r.date, instance: r.id, decideur: nomRole(p, "Sponsor"), description: "", impacts: [], risques: [], creeLe: today() }));
        r.prep.statue = true; toast("Décisions importées : choisis leur statut"); break;
      case "cr-dec-st": { const d = p.decisions.find(x => x.id === id); d.statut = el.dataset.v; break; }
      case "cr-dec-ajout": {
        const t = $("#crDec").value.trim(); if (!t) { $("#crDec").focus(); return; }
        p.decisions.push({ id: uid(), titre: t, statut: $("#crDecSt").value, date: r.date, instance: r.id, decideur: "", description: "", impacts: [], risques: [], creeLe: today() }); break;
      }
      case "cr-act-ajout": {
        const t = $("#crAct").value.trim(); if (!t) { $("#crAct").focus(); return; }
        ajouterAction(p, { texte: t, responsable: $("#crActQui").value.trim(), echeance: $("#crActDate").value, source: "reunion:" + r.id }); break;
      }
      case "cr-clickup":
        (navigator.clipboard?.writeText(crTexteClickUp(p, r)) || Promise.reject()).then(() => toast("📋 Compte rendu copié pour ClickUp : colle-le dans une tâche ou un doc")).catch(() => toast("Copie impossible dans ce navigateur"));
        return;
      case "cr-copier":
        (navigator.clipboard?.writeText(crTexte(p, r)) || Promise.reject()).then(() => toast("📋 Compte rendu copié")).catch(() => toast("Copie impossible dans ce navigateur"));
        return;
      case "cr-mail": {
        const txt = crTexte(p, r); const nums = numerosCopil(pl);
        const dest = participantsReu(p, r).map(x => x.email).filter(Boolean).join(";");
        const court = txt.length <= 1600;
        navigator.clipboard?.writeText(txt).catch(() => {});
        window.location.href = `mailto:${dest}?subject=${encodeURIComponent(`[${p.code || p.nom}] Compte rendu — ${titreReu(r, nums)} du ${fmtDate(r.date)}`)}&body=${encodeURIComponent(court ? txt : "(Le compte rendu est dans ton presse-papiers : colle-le ici avec Cmd/Ctrl + V)")}`;
        toast(court ? "✉️ Messagerie ouverte : relis puis envoie" : "✉️ Compte rendu long : il est copié, colle-le dans le message");
        return;
      }
      case "cr-imprimer": imprimerCR(p, r); return;
      case "cr-diffuse": {
        const c = crDe(p, r); c.diffuseLe = c.diffuseLe ? "" : today();
        if (c.diffuseLe) { if (r.prep) r.prep.statue = true; toast("✅ Réunion réalisée : le compte rendu est prêt à être envoyé"); }
        else toast("↩︎ Réunion repassée en préparation");
        break;
      }
      case "cr-preparee": {
        // les tâches de préparation (avant la réunion) sont cochées avec ; elles se décochent si on revient en arrière
        const T = p.actions.filter(a => a.auto && a.source?.id === r.id && a.echeance <= r.date);
        if (!r.prepareeLe) {
          crDe(p, r); r.prepareeLe = today();
          T.filter(a => !a.fait).forEach(a => { a.fait = true; a.faitLe = today(); a.faitParPrep = true; });
          toast(`✅ Réunion prête${T.length ? ` : ${T.length} tâche(s) de préparation cochée(s)` : ""}`);
        } else {
          delete r.prepareeLe;
          T.filter(a => a.faitParPrep).forEach(a => { a.fait = false; a.faitLe = ""; delete a.faitParPrep; });
          toast("↩︎ Réunion repassée en préparation");
        }
        break;
      }
      case "cr-enregistrer": toast("💾 Préparation enregistrée"); break;
    }
    save(); render();
  });
  document.addEventListener("input", e => {
    const d = e.target.dataset || {}; if (!d.cr && !d.crp) return;
    const p = proj(); const r = p?.planning?.reunions.find(x => x.id === ui.crSel); if (!r) return;
    const c = crDe(p, r);
    if (d.cr) c[d.cr] = e.target.value;
    else { const x = c.points.find(y => y.id === d.crp); if (x) x[d.f] = e.target.value; }
    save();
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    if (e.target.id === "crDec") $("[data-act=cr-dec-ajout]")?.click();
    if (e.target.id === "crAct") $("[data-act=cr-act-ajout]")?.click();
  });

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Jours fériés et fermetures (communs à tous les projets)
  // ═══════════════════════════════════════════════════════════════
  function calendrier() { S.calendrier = S.calendrier || { alsace: false, pentecoteTravaillee: false, fermetures: [] }; return S.calendrier; }
  function paques(an) { // dimanche de Pâques (algorithme de Meeus)
    const a = an % 19, b = Math.floor(an / 100), c = an % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mois = Math.floor((h + l - 7 * m + 114) / 31), jour = ((h + l - 7 * m + 114) % 31) + 1;
    return `${an}-${String(mois).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
  }
  const feriesCache = {};
  function feriesAnnee(an) {
    const C = calendrier(); const cle = `${an}${C.alsace ? "a" : ""}${C.pentecoteTravaillee ? "p" : ""}`;
    if (feriesCache[cle]) return feriesCache[cle];
    const P = paques(an);
    const L = [[`${an}-01-01`, "Jour de l'an"], [addJ(P, 1), "Lundi de Pâques"], [`${an}-05-01`, "Fête du travail"], [`${an}-05-08`, "Victoire 1945"], [addJ(P, 39), "Ascension"],
      ...(C.pentecoteTravaillee ? [] : [[addJ(P, 50), "Lundi de Pentecôte"]]), [`${an}-07-14`, "Fête nationale"], [`${an}-08-15`, "Assomption"], [`${an}-11-01`, "Toussaint"], [`${an}-11-11`, "Armistice 1918"], [`${an}-12-25`, "Noël"]];
    if (C.alsace) L.push([addJ(P, -2), "Vendredi saint"], [`${an}-12-26`, "Saint-Étienne"]);
    return (feriesCache[cle] = new Map(L.sort((x, y) => x[0].localeCompare(y[0]))));
  }
  const ferie = s => feriesAnnee(+s.slice(0, 4)).get(s) || null;
  const fermeture = s => calendrier().fermetures.find(f => f.debut && f.fin && f.debut <= s && s <= f.fin) || null;
  const nonOuvre = s => jSem(s) % 6 === 0 || !!ferie(s) || !!fermeture(s);
  const raisonNonOuvre = s => ferie(s) ? `🎌 ${ferie(s)}` : fermeture(s) ? `🏖️ ${fermeture(s).libelle || "Fermeture"}` : jSem(s) % 6 === 0 ? "week-end" : "";
  const alerteJour = s => s && nonOuvre(s) ? `<span class="pill warn" title="Cette date n'est pas un jour ouvré">⚠️ ${raisonNonOuvre(s)}</span>` : "";
  // Jours fériés et fermetures entre deux dates (pour les frises)
  function joursNonOuvres(debut, fin) {
    const L = [];
    for (let an = +debut.slice(0, 4); an <= +fin.slice(0, 4); an++) feriesAnnee(an).forEach((nom, d) => { if (d >= debut && d <= fin && jSem(d) % 6) L.push({ d, nom }); });
    return { feries: L, fermetures: calendrier().fermetures.filter(f => f.debut && f.fin && f.fin >= debut && f.debut <= fin) };
  }

  // Recalcule tous les plannings après un changement de calendrier (les dates 🔒 ne bougent pas)
  function appliquerCalendrier() {
    let n = 0, np = 0;
    S.projets.filter(p => p.planning?.methode).forEach(p => {
      const avant = structuredClone(p.planning); genererPlanning(p, p.planning); syncTaches(p);
      const L = diffPlanning(avant, p.planning).filter(x => !x.ajout && !x.suppr); if (L.length) { n += L.length; np++; }
    });
    save(); render();
    toast(n ? `📅 ${n} date(s) décalée(s) dans ${np} projet(s) · les dates 🔒 n'ont pas bougé` : "📅 Calendrier enregistré : aucune date à décaler");
  }
  // Réunions verrouillées ou ajoutées à la main qui tombent un jour non ouvré
  const conflitsCalendrier = () => S.projets.flatMap(p => (p.planning?.reunions || []).filter(r => !r.annulee && r.date >= today() && nonOuvre(r.date)).map(r => ({ p, r })));

  function vueReglages() {
    const C = calendrier(); const an = +today().slice(0, 4);
    const conflits = conflitsCalendrier();
    const liste = a => [...feriesAnnee(a)].map(([d, nom]) => `<div class="kv"><span>${nom}</span><span class="muted">${fmtCourt(d)}${jSem(d) % 6 ? "" : " · week-end"}</span></div>`).join("");
    return `
      <div class="toolbar"><h2 style="margin:0">⚙️ Réglages</h2><span class="muted">communs à tous tes projets</span></div>
      ${blocThemes()}
      ${blocNouveautesReglages()}
      <section class="panel" style="margin-bottom:16px"><div class="row"><div style="flex:1"><h3 style="margin:0">💾 Mes données</h3>
        <div class="muted" style="font-size:.88rem;margin-top:4px">${fichier.dir ? "📁 Dossier" : "📄 Fichier"} <b>${nomSupport()}</b>${fichier.dir ? ` · un fichier par projet (${S.projets.length}) + ${COMMUN}` : ""}${fichier.derniere ? ` · dernier enregistrement à ${fichier.derniere.toLocaleTimeString(localeTag())}` : ""}</div></div>
        <button class="btn ghost small" data-act="stockage">Gérer : changer de dossier, copies, ajouter un projet</button></div></section>
      <section class="panel" style="margin-bottom:16px"><div class="row"><div style="flex:1"><h3 style="margin:0">👥 Annuaire</h3>
        <div class="muted" style="font-size:.88rem;margin-top:4px">${S.annuaire.length} personne(s), communes à tous tes projets</div></div>
        <button class="btn ghost small" data-act="pp-annu-ouvrir" data-id="charge">📊 Charge tous projets</button>
        <button class="btn small" data-act="pp-annu-ouvrir" data-id="liste">Ouvrir l'annuaire</button></div></section>
      <section class="panel" style="margin-bottom:16px"><h3 style="margin:0 0 4px">🗂️ Mes projets</h3>
        <div class="muted" style="font-size:.86rem;margin-bottom:8px">📤 Télécharge le fichier d'un projet seul (avec les fiches de ses interlocuteurs) pour l'envoyer à un autre PO. 🗑️ Supprimer : ${fichier.dir ? "le fichier du projet est déplacé dans le sous-dossier « corbeille »." : "pense à exporter une copie avant."}</div>
        ${S.projets.length ? S.projets.map(q => `<div class="kv" style="align-items:center"><span>${esc(q.emoji)} <b>${esc(q.nom)}</b>${q.code ? ` <span class="code-pill">${esc(q.code)}</span>` : ""}<span class="muted" style="font-size:.8rem"> · ${q.risques.length} risque(s)</span></span>
          <span class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn ghost small" data-act="rg-export" data-id="${q.id}">📤 Fichier du projet</button><button class="btn danger small" data-act="rg-suppr" data-id="${q.id}">🗑️ Supprimer</button></span></div>`).join("") : `<p class="muted" style="margin:0">Aucun projet.</p>`}
      </section>
      <section class="panel" style="margin-bottom:16px"><div class="row"><div style="flex:1"><h3 style="margin:0">📘 Documentation</h3>
        <div class="muted" style="font-size:.88rem;margin-top:4px">Le manuel pour utiliser l'appli au quotidien ; la documentation technique pour l'installer, la maintenir ou la présenter au service informatique.</div></div>
        <a class="btn ghost small" href="manuel/" target="_blank" rel="noopener">📗 Manuel utilisateur</a>
        <a class="btn small" href="manuel/doc-technique.html" target="_blank" rel="noopener">🛠️ Documentation technique</a></div></section>
      <section class="panel" style="margin-bottom:16px"><div class="row"><div style="flex:1"><h3 style="margin:0">🌐 Langue</h3>
        <div class="muted" style="font-size:.88rem;margin-top:4px">La langue de l'appli. Tes saisies restent telles que tu les as écrites.</div></div>
        <select class="inp" id="esLangue" data-es-langue data-keep-source aria-label="Langue / Language" style="width:auto"><option value="fr" ${window.I18N?.language === "en" ? "" : "selected"}>Français</option><option value="en" ${window.I18N?.language === "en" ? "selected" : ""}>English</option></select></div></section>
      ${blocEditeurLibelles()}
      ${conflits.length ? `<div class="panel" style="margin-bottom:16px;border-color:#f3d3b5;background:#fdf6ee"><h3>⚠️ ${conflits.length} réunion(s) à venir tombent un jour non ouvré</h3><p class="muted" style="margin:0 0 8px;font-size:.88rem">Ce sont des réunions verrouillées 🔒 ou ajoutées à la main : l'outil ne les déplace pas tout seul.</p>
        ${conflits.map(({ p, r }) => `<div class="kv clic" data-act="aj-go" data-p="${p.id}" data-k="reunion" data-id="${r.id}"><span>${esc(p.emoji)} ${esc(p.nom)} · ${esc(titreReu(r, numerosCopil(p.planning)))}</span><span>${fmtCourt(r.date)} ${alerteJour(r.date)}</span></div>`).join("")}</div>` : ""}
      <div class="two-col">
        <section class="panel">
          <h3>🎌 Jours fériés français</h3>
          <p class="muted" style="margin-top:0;font-size:.88rem">Calculés automatiquement chaque année (Pâques, Ascension, Pentecôte compris). Aucune réunion ni tâche n'est placée ces jours-là.</p>
          <label class="type-row"><input type="checkbox" data-cal="pentecoteTravaillee" ${C.pentecoteTravaillee ? "checked" : ""}><span>Le lundi de Pentecôte est travaillé (journée de solidarité)</span></label>
          <label class="type-row"><input type="checkbox" data-cal="alsace" ${C.alsace ? "checked" : ""}><span>Alsace-Moselle : ajouter le Vendredi saint et le 26 décembre</span></label>
          <details style="margin-top:10px"><summary class="link">Voir les jours fériés ${an} et ${an + 1}</summary><h3 style="margin-top:10px">${an}</h3>${liste(an)}<h3 style="margin-top:12px">${an + 1}</h3>${liste(an + 1)}</details>
        </section>
        <section class="panel">
          <div class="row" style="margin-bottom:8px"><h3 style="margin:0">🏖️ Fermetures de l'entreprise</h3><span class="spacer"></span><button class="btn small ghost" data-act="cal-ajout">＋ Fermeture</button></div>
          <p class="muted" style="margin-top:0;font-size:.88rem">Ex : fermeture de Noël, pont, semaines d'août. Les réunions et tâches qui tombent dedans sont décalées au premier jour ouvré.</p>
          ${C.fermetures.length ? `<div class="pl-table">${C.fermetures.slice().sort((a, b) => (a.debut || "").localeCompare(b.debut || "")).map(f => `
            <div class="pl-tr ferm"><input class="inp" data-fe="${f.id}" data-f="libelle" value="${esc(f.libelle)}" placeholder="Libellé"><input class="inp" type="date" data-fe="${f.id}" data-f="debut" value="${esc(f.debut)}"><input class="inp" type="date" data-fe="${f.id}" data-f="fin" value="${esc(f.fin)}"><button class="x-btn" data-act="cal-suppr" data-id="${f.id}" title="Supprimer">✕</button></div>`).join("")}</div>` : `<p class="muted">Aucune fermeture.</p>`}
        </section>
      </div>
      <p class="muted" style="font-size:.82rem;margin-top:12px">Chaque changement recalcule les plannings de tous tes projets ; seules les dates non verrouillées 🔓 bougent.</p>`;
  }

  const LABELS_PAGE_SIZE = 40;
  function libellesFiltres() {
    const q = ui.labelQuery.trim().toLocaleLowerCase(localeTag());
    const all = window.I18N.entries();
    const filtered = ui.labelOnlyUntranslated ? all.filter(x => x.untranslated) : all;
    return q ? filtered.filter(x => `${x.fr}\n${x.en}\n${x.key}`.toLocaleLowerCase(localeTag()).includes(q)) : filtered;
  }
  function lignesEditeurLibelles() {
    const L = libellesFiltres(); const debut = ui.labelPage * LABELS_PAGE_SIZE;
    return L.slice(debut, debut + LABELS_PAGE_SIZE).map(x => `<tr>
      <td><div class="label-fr" data-keep-source>${esc(x.fr)}</div></td>
      <td><div class="label-en-cell"><textarea class="label-en-input" data-keep-source data-label-key="${esc(x.key)}" aria-label="${esc(window.I18N.t("labels.englishField"))}" spellcheck="true">${esc(x.en)}</textarea><span class="label-error" hidden>${esc(window.I18N.t("labels.variablesError"))}</span></div></td>
    </tr>`).join("") || `<tr><td colspan="2" class="muted label-empty">${esc(window.I18N.t("labels.noResults"))}</td></tr>`;
  }
  function actualiserEditeurLibelles() {
    const rows = $("#labelRows"); if (!rows) return;
    const L = libellesFiltres(); const debut = L.length ? ui.labelPage * LABELS_PAGE_SIZE + 1 : 0; const fin = Math.min((ui.labelPage + 1) * LABELS_PAGE_SIZE, L.length);
    rows.innerHTML = lignesEditeurLibelles();
    $("#labelRange").textContent = window.I18N.t("labels.range", { start: debut, end: fin, total: L.length });
    $("#labelPrev").disabled = ui.labelPage <= 0;
    $("#labelNext").disabled = (ui.labelPage + 1) * LABELS_PAGE_SIZE >= L.length;
    window.I18N.apply(rows);
  }
  function blocEditeurLibelles() {
    const L = libellesFiltres(); const debut = L.length ? ui.labelPage * LABELS_PAGE_SIZE + 1 : 0; const fin = Math.min((ui.labelPage + 1) * LABELS_PAGE_SIZE, L.length);
    return `<section class="panel label-settings" style="margin-bottom:16px">
      <div class="row label-settings-head"><div style="flex:1"><h3 style="margin:0">${window.I18N.t("labels.title")}</h3><p class="muted" style="margin:5px 0 0">${window.I18N.t("labels.help")}</p></div>
        ${!DEMO_MODE ? `<button class="btn ghost small" data-act="labels-reset">${window.I18N.t("labels.reset")}</button>` : ""}</div>
      <div class="row label-settings-tools"><input class="inp" id="labelSearch" type="search" aria-label="${esc(window.I18N.t("labels.search"))}" placeholder="${esc(window.I18N.t("labels.search"))}" value="${esc(ui.labelQuery)}"><label class="label-untranslated-filter"><input id="labelOnlyUntranslated" type="checkbox" ${ui.labelOnlyUntranslated ? "checked" : ""}> ${esc(window.I18N.t("labels.untranslatedOnly"))}</label><span class="muted" id="labelRange">${window.I18N.t("labels.range", { start: debut, end: fin, total: L.length })}</span></div>
      <div class="label-table-wrap"><table class="label-table"><thead><tr><th>${window.I18N.t("labels.frenchColumn")}</th><th>${window.I18N.t("labels.englishColumn")}</th></tr></thead><tbody id="labelRows">${lignesEditeurLibelles()}</tbody></table></div>
      <div class="row label-settings-pager"><span class="spacer"></span><button class="btn ghost small" id="labelPrev" data-act="labels-page" data-dir="-1" ${ui.labelPage <= 0 ? "disabled" : ""}>${window.I18N.t("labels.previous")}</button><button class="btn ghost small" id="labelNext" data-act="labels-page" data-dir="1" ${(ui.labelPage + 1) * LABELS_PAGE_SIZE >= L.length ? "disabled" : ""}>${window.I18N.t("labels.next")}</button></div>
    </section>`;
  }

  document.addEventListener("input", e => {
    if (e.target.id === "labelSearch") {
      ui.labelQuery = e.target.value; ui.labelPage = 0; actualiserEditeurLibelles(); return;
    }
    const key = e.target.dataset?.labelKey; if (!key || DEMO_MODE) return;
    const result = window.I18N.setEnglishOverride(key, e.target.value);
    e.target.setAttribute("aria-invalid", String(!result.ok));
    const error = e.target.parentElement.querySelector(".label-error");
    if (error) error.hidden = result.ok;
  });
  document.addEventListener("change", e => {
    if (e.target.id === "labelOnlyUntranslated") {
      ui.labelOnlyUntranslated = e.target.checked; ui.labelPage = 0; actualiserEditeurLibelles();
    } else if (ui.labelOnlyUntranslated && e.target.dataset?.labelKey) {
      ui.labelPage = 0; actualiserEditeurLibelles();
    }
  });

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    const { act, id } = el.dataset;
    if (act === "labels-page") { ui.labelPage = Math.max(0, ui.labelPage + (+el.dataset.dir || 0)); actualiserEditeurLibelles(); return; }
    if (act === "labels-reset") { window.I18N.resetEnglishOverrides(); ui.labelPage = 0; actualiserEditeurLibelles(); toast(window.I18N.t("labels.resetDone")); return; }
    if (act === "reglages") { allerA("reglages"); return; }
    if (act === "rg-export") { const q = S.projets.find(x => x.id === id); if (q) exporterProjet(q); return; }
    if (act === "rg-suppr") {
      const q = S.projets.find(x => x.id === id); if (!q) return;
      openModal(`
        <div class="modal-head"><div class="row"><h2 style="margin:0">Supprimer « ${esc(q.nom)} » ?</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
        <div class="modal-body">
          <p style="margin-top:0">Le projet et tout son contenu disparaissent de Cockpit : risques, actions, réunions et comptes rendus, livrables, budget, journal…</p>
          <p>${fichier.dir ? "Son fichier est déplacé dans le sous-dossier « corbeille » de ton dossier de données : tu pourras le réimporter si besoin." : "Il n'y aura pas de copie : télécharge le fichier du projet avant, si tu veux le garder."}</p>
          <label class="es-petit" style="display:block;margin-top:14px">Pour confirmer, tape le nom du projet :</label>
          <input class="inp" id="supprNom" autocomplete="off" placeholder="${esc(q.nom)}" data-keep-source style="width:100%;margin-top:6px">
        </div>
        <div class="modal-foot"><button class="btn ghost" data-act="rg-export" data-id="${q.id}">📤 Télécharger une copie</button><span class="spacer"></span><button class="btn light" data-act="close-modal">Annuler</button><button class="btn danger" id="supprOk" data-act="rg-suppr-ok" data-id="${q.id}" disabled>Supprimer le projet</button></div>`);
      const inp = $("#supprNom"), ok = $("#supprOk"); const norm = t => t.trim().toLowerCase().replace(/\s+/g, " ");
      inp.addEventListener("input", () => { ok.disabled = norm(inp.value) !== norm(q.nom); }); inp.focus(); return;
    }
    if (act === "rg-suppr-ok") {
      const q = S.projets.find(x => x.id === id); if (!q || el.disabled) return;
      S.projets = S.projets.filter(x => x.id !== id); if (S.actif === id) S.actif = S.projets[0]?.id || null;
      ui.ecran = "portefeuille"; save(); closeModal(); toast(`🗑️ Projet « ${q.nom} » supprimé`); return;
    }
    if (act === "cal-ajout") { calendrier().fermetures.push({ id: uid(), libelle: "Fermeture", debut: "", fin: "" }); save(); render(); return; }
    if (act === "cal-suppr") { const C = calendrier(); C.fermetures = C.fermetures.filter(f => f.id !== id); appliquerCalendrier(); }
  });
  document.addEventListener("change", e => {
    const d = e.target.dataset || {};
    if (d.cal) { calendrier()[d.cal] = e.target.checked; appliquerCalendrier(); }
    if (d.fe) {
      const f = calendrier().fermetures.find(x => x.id === d.fe); if (!f) return;
      f[d.f] = e.target.value;
      if (d.f === "debut" && f.debut && (!f.fin || f.fin < f.debut)) f.fin = f.debut;
      if (f.debut && f.fin) appliquerCalendrier(); else { save(); render(); }
    }
  });
