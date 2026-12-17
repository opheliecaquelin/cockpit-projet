// Cockpit Projet · 07-mep-documents.js : Journal de bord, mise en production, tests et anomalies, livrables, modèles de documents, retex, captures, liens.
// Les fichiers js/ se chargent dans l'ordre (voir index.html) et partagent leurs déclarations.
"use strict";

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Journal de bord, mise en production, tests & anomalies, formation, MCO
  // ═══════════════════════════════════════════════════════════════
  const urlOk = u => { u = String(u || "").trim(); return !u ? "" : /^(https?:|mailto:)/i.test(u) ? u : "https://" + u; };
  const lienExt = (u, txt) => u ? `<a href="${esc(urlOk(u))}" target="_blank" rel="noopener">${esc(txt || u)} ↗</a>` : "";
  function csvDl(p, nom, cols, rows) {
    const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
    telecharger(`${nom}-${nomFichier(p)}-${today()}.csv`, "﻿" + [cols.map(q).join(";"), ...rows.map(r => r.map(q).join(";"))].join("\n"), "text/csv;charset=utf-8");
    toast("📊 Export CSV téléchargé");
  }
  const maintenantHM = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, "0")}h${String(d.getMinutes()).padStart(2, "0")}`; };
  const fmtLong = d => d ? new Date(d + "T00:00").toLocaleDateString(localeTag(), { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "";
  const texteHtml = s => esc(s || "").replace(/\n/g, "<br>");
  const decalOuvres = (d, n) => { if (n >= 0) return n ? addOuvres(d, n) : d; let x = d, k = 0; while (n < 0 && k++ < 400) { x = addJ(x, -1); if (!nonOuvre(x)) n++; } return x; };
  Object.assign(ui, { jnQ: "", jnEdit: null, vueQa: "tests", qaCamp: "", qaFiltre: "ouvertes", qaGrav: "", fmSel: null });

  // ─────────────── 📓 Journal de bord : une note par jour, datée automatiquement
  function journalDe(p) {
    const t = today();
    p.journal = (Array.isArray(p.journal) ? p.journal : []).filter(x => x.date === t || (x.texte || "").trim() || x.captures?.length);
    return p.journal;
  }
  function noteDuJour(p, d = today()) {
    const J = journalDe(p); let x = J.find(y => y.date === d);
    if (!x) { x = { id: uid(), date: d, texte: "", captures: [], majLe: "" }; J.push(x); }
    return x;
  }
  function vueJournalBord(p) {
    const t = today(); const auj = noteDuJour(p); const q = (ui.jnQ || "").trim().toLowerCase();
    const L = journalDe(p).filter(x => x.date !== t).sort((a, b) => b.date.localeCompare(a.date)).filter(x => !q || (x.texte || "").toLowerCase().includes(q) || fmtLong(x.date).includes(q));
    const nb = journalDe(p).filter(x => (x.texte || "").trim()).length;
    const entree = x => { const ed = ui.jnEdit === x.id;
      return `<section class="panel jn-note"><div class="row"><h3 style="margin:0">${fmtLong(x.date).replace(/^./, c => c.toUpperCase())}</h3><span class="spacer"></span>
          <button class="btn ghost small cp-tools" data-act="jn-edit" data-id="${x.id}">${ed ? "✓ Terminé" : "✏️ Modifier"}</button></div>
        ${ed ? `${jnOutils(p, x)}<textarea class="inp jn-txt" rows="${Math.min(30, Math.max(6, (x.texte || "").split("\n").length + 1))}" data-jn-txt="${x.id}" data-capt="${x.id}">${esc(x.texte)}</textarea>${jnZonePuces(p, x)}` : `${jnLiens(p, x)}<div class="jn-texte">${texteHtml(x.texte) || `<span class="muted">Captures seulement</span>`}</div>`}
        ${ed || x.captures?.length ? zoneCaptures(x) : ""}</section>`; };
    return `<div class="toolbar cp-tools"><h2 style="margin:0">📓 Journal de bord</h2><span class="muted">${nbTxt(nb, "jour noté", "jours notés")}</span><span class="spacer"></span>
        <input class="inp jn-q" type="search" data-jn-q placeholder="🔍 Chercher dans le journal" value="${esc(ui.jnQ || "")}">
        <button class="btn ghost small" data-act="jn-autre">＋ Autre date</button><button class="btn ghost small" data-act="jn-export">⬇️ Exporter</button><button class="btn small" data-act="capture">⛶ Mode capture</button></div>
      <p class="aide-i">Ta mémoire du projet : ce qui s'est passé dans la journée, un appel du sponsor, une information de couloir, un engagement pris à l'oral. Une note par jour, datée automatiquement et enregistrée au fil de la frappe. Tu peux y coller des captures d'écran.</p>
      <section class="panel jn-auj"><div class="row"><h3 style="margin:0">✍️ Aujourd'hui · ${fmtLong(t)}</h3><span class="spacer"></span>
          <button class="btn ghost small cp-tools" data-act="jn-heure" data-id="${auj.id}" title="Commencer une ligne par l'heure">🕒 Horodater</button></div>
        ${jnOutils(p, auj)}
        <textarea class="inp jn-txt" rows="${Math.min(30, Math.max(7, (auj.texte || "").split("\n").length + 1))}" data-jn-txt="${auj.id}" data-capt="${auj.id}" placeholder="Ce qui s'est passé aujourd'hui sur le projet…">${esc(auj.texte)}</textarea>${jnZonePuces(p, auj)}${zoneCaptures(auj)}</section>
      ${L.length ? L.map(entree).join("") : `<p class="muted" style="text-align:center">${q ? "Aucune note ne correspond à la recherche." : "Les notes des jours précédents s'afficheront ici."}</p>`}`;
  }
  function ouvrirNoteAutreDate(p) {
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">📓 Note pour une autre date</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body"><div class="field"><label>Date</label><input type="date" id="jnDate" value="${addJ(today(), -1)}"></div>
        <div class="field"><label>Note</label><textarea id="jnTxt" rows="6" placeholder="Ce qui s'est passé ce jour-là…"></textarea></div>
        <div class="aide">S'il existe déjà une note à cette date, le texte est ajouté à la suite.</div></div>
      <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="jnOk">Ajouter</button></div></div>`);
    $("#jnOk").onclick = () => {
      const d = $("#jnDate").value, txt = $("#jnTxt").value.trim(); if (!d || !txt) { toast("✋ Indique la date et la note"); return; }
      const x = noteDuJour(p, d); x.texte = [x.texte, txt].filter(s => (s || "").trim()).join("\n"); x.majLe = new Date().toISOString(); save(); closeModal(); toast(`📓 Note du ${fmtDate(d)} enregistrée`);
    };
  }
  function exporterJournal(p) {
    const L = journalDe(p).filter(x => (x.texte || "").trim()).sort((a, b) => a.date.localeCompare(b.date));
    if (!L.length) { toast("Le journal est vide"); return; }
    const txt = [`Journal de bord · ${p.nom}`, "", ...L.flatMap(x => [`── ${fmtLong(x.date)} ──`, x.texte.trim(), ""])].join("\n");
    telecharger(`journal-${nomFichier(p)}-${today()}.txt`, "﻿" + txt, "text/plain;charset=utf-8"); toast("⬇️ Journal exporté");
  }

  // ─────────────── Journal de bord → compte rendu de réunion et actions
  // Un bloc « ── Compte rendu ── » dans une note : Réunion, Jour, Lieu, Présents, puis les rubriques Points abordés, Décisions, Actions (une ligne par élément)
  const JN_SEP = "── Compte rendu ──", JN_FAIT = "→ action créée";
  const jnNorm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
  const JN_JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const JN_MOIS = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];
  function jnLire(texte) {
    const L = String(texte || "").split("\n"); const blocs = [], actions = []; let b = null, sec = null, vide = false;
    L.forEach((ligne, i) => {
      const t = ligne.trim();
      if (!t) { vide = true; return; }
      if (/^[─—\-=_]{2,}\s*compte rendu\s*[─—\-=_]*$/i.test(t)) { b = { debut: i, champs: {}, lignes: {}, points: [], decisions: [], actions: [], crLigne: null }; blocs.push(b); sec = null; vide = false; return; }
      let m = t.match(/^(réunion|reunion|objet|jour|date|lieu|présents|presents|participants|cr créé|cr cree)\s*:\s*(.*)$/i);
      if (m && b) { const k0 = jnNorm(m[1]); const k = { objet: "reunion", date: "jour", participants: "presents" }[k0] || k0;
        if (k.startsWith("cr cree")) b.crLigne = i; else { b.champs[k] = m[2].trim(); b.lignes[k] = i; } sec = null; vide = false; return; }
      m = t.replace(/\([^)]*\)/g, "").trim().match(/^(points? abord\S*|d[ée]cisions?|actions?)\s*:\s*(.*)$/i);
      if (m) { const k = jnNorm(m[1]); sec = k.startsWith("point") ? "points" : k.startsWith("decision") ? "decisions" : "actions"; vide = false; if (!m[2]) return; }
      if (!sec) return;
      const puce = /^[-•*–]\s*/.test(t); const item = (m ? m[2] : t).replace(/^[-•*–]\s*/, "").trim();
      if (!puce && !m && (vide || sec !== "points")) { sec = null; vide = false; return; }
      vide = false; if (!item) return;
      if (sec === "points") { const last = b?.points[b.points.length - 1]; if (!puce && !m && last) last.notes = [last.notes, item].filter(Boolean).join("\n"); else if (b) b.points.push(jnPoint(item)); return; }
      if (sec === "decisions") { b?.decisions.push({ i, brut: item }); return; }
      const a = { i, brut: item, fait: item.includes(JN_FAIT), bloc: b }; actions.push(a); b?.actions.push(a);
    });
    return { blocs, actions, lignes: L };
  }
  const jnPoint = s => { const k = s.indexOf(" : "); return k > 0 ? { titre: s.slice(0, k).trim(), notes: s.slice(k + 3).trim() } : { titre: s.replace(/\s*:\s*$/, ""), notes: "" }; };
  function jnDate(s, d0) {
    let t = jnNorm(s).replace(/^(pour|avant|d'ici|d ici|au plus tard|echeance|le)\s*:?\s+/, "").replace(/^le\s+/, "").replace(/\s+prochain$/, "").trim();
    t = t.replace(new RegExp(`^(${JN_JOURS.join("|")})\\s+(?=\\d)`), "");
    if (!t) return "";
    const iso = (y, m, d) => { const x = new Date(Date.UTC(y, m - 1, d)); return x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? x.toISOString().slice(0, 10) : ""; };
    const finMois = (y, m) => new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
    const [Y, M] = d0.split("-").map(Number); let m;
    const plusTard = (f, y, mo, d) => { let r = f(y, mo, d); if (r && r < addJ(d0, -60)) r = f(y + 1, mo, d); return r; };
    if ((m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/))) return iso(+m[1], +m[2], +m[3]);
    if ((m = t.match(/^(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2,4}))?$/))) return m[3] ? iso(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2], +m[1]) : plusTard(iso, Y, +m[2], +m[1]);
    if (t === "aujourd'hui" || t === "aujourdhui") return d0;
    if (t === "demain") return addJ(d0, 1);
    if ((m = t.match(/^([sj])\s*\+\s*(\d+)$/))) return addJ(d0, +m[2] * (m[1] === "s" ? 7 : 1));
    if ((m = t.match(/^dans (\d+) (jours?|semaines?)$/))) return addJ(d0, +m[1] * (m[2].startsWith("s") ? 7 : 1));
    const j = JN_JOURS.indexOf(t); if (j >= 0) { const w = new Date(d0 + "T12:00:00").getDay(); return addJ(d0, ((j - w + 7) % 7) || 7); }
    if (/^fin (de |du )?(la )?semaine$/.test(t)) { const w = new Date(d0 + "T12:00:00").getDay(); return addJ(d0, ((5 - w + 7) % 7) || 7); }
    if (/^fin (de |du )?mois$/.test(t)) return finMois(Y, M);
    if ((m = t.match(/^(?:fin |mi-?)?(?:de |d')?(\w+)(?: (\d{4}))?$/)) && JN_MOIS.includes(m[1])) { const mo = JN_MOIS.indexOf(m[1]) + 1; const y = m[2] ? +m[2] : Y;
      const f = t.startsWith("mi") ? (yy, mm) => iso(yy, mm, 15) : (yy, mm) => finMois(yy, mm); return m[2] ? f(y, mo) : plusTard(f, y, mo); }
    if ((m = t.match(/^(\d{1,2})(?:er)?(?: (\w+))?(?: (\d{4}))?$/))) {
      if (m[2]) { const mo = JN_MOIS.indexOf(m[2]) + 1; if (!mo) return ""; return m[3] ? iso(+m[3], mo, +m[1]) : plusTard(iso, Y, mo, +m[1]); }
      let r = iso(Y, M, +m[1]); if (r && r < d0) r = M === 12 ? iso(Y + 1, 1, +m[1]) : iso(Y, M + 1, +m[1]); return r;
    }
    return "";
  }
  function jnPersonne(p, nom) {
    const brut = String(nom || "").trim(); const n = jnNorm(brut.replace(/\([^)]*\)/g, "").replace(/^@/, ""));
    if (!n) return { nom: "", ok: false };
    const I = p.interlocuteurs.map(i => ({ i, nom: personne(i.personneId)?.nom || "" })).filter(x => x.nom);
    let c = I.filter(x => jnNorm(x.nom) === n);
    if (c.length !== 1) c = I.filter(x => { const w = jnNorm(x.nom).split(" "); return w[0] === n || w[w.length - 1] === n || jnNorm(x.nom).startsWith(n + " "); });
    return c.length === 1 ? { nom: c[0].nom, ok: true, iid: c[0].i.id } : { nom: brut, ok: false };
  }
  function jnAction(p, brut, d0) {
    let s = brut.replace(JN_FAIT, "").trim(); let qui = "", echeance = "";
    const at = s.match(/@([\p{L}][\p{L}'-]*)/u); if (at) { qui = at[1]; s = s.replace(at[0], "").replace(/\s{2,}/g, " ").trim(); }
    const parts = s.split(/\s+[·|]\s+|\s+—\s+|\s*·\s*/).map(x => x.trim()).filter(Boolean);
    let texte = parts.shift() || s;
    parts.forEach(x => { const d = !echeance && jnDate(x, d0); if (d) echeance = d; else if (!qui) qui = x; });
    if (!echeance) { const w = texte.split(" "); for (let n = Math.min(5, w.length - 2); n >= 1; n--) { const fin = w.slice(-n).join(" "); if (/^\d+$/.test(fin)) continue; const d = jnDate(fin, d0); if (d) { echeance = d; texte = w.slice(0, -n).join(" ").replace(/[\s,;:–-]+$/, ""); break; } } }
    const P = jnPersonne(p, qui);
    return { texte, qui: P.nom, quiOk: P.ok, echeance };
  }
  const jnReusDuJour = (p, d) => (p.planning?.reunions || []).filter(r => !r.annulee && r.date === d).sort((a, b) => heureOk(a.heure).localeCompare(heureOk(b.heure)));
  // Trame de CR d'une réunion ordinaire (jamais celle d'une cérémonie agile, même si une revue de sprint a lieu ce jour-là)
  function jnModele(p, x) {
    return [JN_SEP, "Réunion : ", `Jour : ${fmtLong(x.date)}`, "Lieu : ", "Présents : ", "Points abordés :",
      "- Objectif de la réunion : ", "- Points abordés :", "- Prochaine réunion : ", "Décisions :", "- ", "Actions (une par ligne : action · qui · échéance) :", "- "].join("\n");
  }
  // Barre de boutons, présents à ajouter et liens vers les CR créés (rafraîchis pendant la frappe)
  function jnBarre(p, x) {
    const J = jnLire(x.texte); const nA = J.actions.filter(a => !a.fait).length; const nB = J.blocs.filter(b => b.crLigne == null).length;
    return `<button class="btn ghost small" data-act="jn-formater" data-id="${x.id}" title="Ajoute sous la note un modèle de compte rendu : jour, lieu, présents, points abordés, décisions, actions">📝 Formater pour un CR</button>`
      + (nA ? `<button class="btn ghost small" data-act="jn-actions" data-id="${x.id}" title="Crée une action par ligne écrite sous « Actions : »">☑️ Générer les actions (${nA})</button>` : "")
      + (nB ? `<button class="btn small" data-act="jn-transformer" data-id="${x.id}" title="Crée ou complète la réunion et son compte rendu">📄 Transformer en CR de réunion</button>` : "");
  }
  function jnPuces(p, x) {
    const b = jnLire(x.texte).blocs.filter(y => y.crLigne == null).pop(); if (!b || b.lignes.presents == null) return "";
    const deja = (b.champs.presents || "").split(/[,;]/).map(n => jnPersonne(p, n).iid).filter(Boolean);
    const I = p.interlocuteurs.filter(i => !deja.includes(i.id) && personne(i.personneId)?.nom); if (!I.length) return "";
    return `<span class="muted">Ajouter aux présents :</span>${I.map(i => `<button class="jn-puce" data-act="jn-pres" data-id="${x.id}" data-v="${esc(personne(i.personneId).nom)}">${esc(personne(i.personneId).nom)}</button>`).join("")}${I.length > 1 ? `<button class="jn-puce tous" data-act="jn-pres" data-id="${x.id}" data-v="*">Toute l'équipe</button>` : ""}`;
  }
  function jnLiens(p, x) {
    const nums = p.planning ? numerosCopil(p.planning) : new Map();
    return (x.crs || []).map(c => p.planning?.reunions.find(r => r.id === c.reu)).filter(Boolean).map(r => `<div class="jn-cr-lien"><span>✓ Transformé en CR : <b>${esc(titreReu(r, nums))}</b> du ${fmtDate(r.date)}</span><button class="btn ghost small" data-act="jn-ouvrir-cr" data-id="${r.id}">Ouvrir le CR</button></div>`).join("");
  }
  const jnOutils = (p, x) => `${jnLiens(p, x)}<div class="jn-cr-barre cp-tools" data-jn-barre="${x.id}">${jnBarre(p, x)}</div>`;
  const jnZonePuces = (p, x) => `<div class="jn-puces cp-tools" data-jn-puces="${x.id}">${jnPuces(p, x)}</div>`;
  const jnNote = (p, id) => journalDe(p).find(y => y.id === id);
  function jnEcrire(x, texte) { x.texte = texte; x.majLe = new Date().toISOString(); save(); }

  function jnFormater(p, x) {
    const avant = (x.texte || "").replace(/\s+$/, "");
    const texte = (avant ? avant + "\n\n" : "") + jnModele(p, x);
    jnEcrire(x, texte); render();
    const ta = $(`[data-jn-txt="${x.id}"]`); if (!ta) return;
    const k = texte.lastIndexOf("Réunion : ") + "Réunion : ".length; ta.focus(); ta.setSelectionRange(k, k);
  }
  function jnAjouterPresent(p, x, nom) {
    const J = jnLire(x.texte); const b = J.blocs.filter(y => y.crLigne == null).pop(); if (!b || b.lignes.presents == null) return;
    const L = J.lignes; const cur = (b.champs.presents || "").split(/[,;]/).map(s => s.trim()).filter(Boolean);
    const ajout = nom === "*" ? p.interlocuteurs.map(i => personne(i.personneId)?.nom).filter(n => n && !cur.some(c => jnPersonne(p, c).nom === n)) : [nom];
    L[b.lignes.presents] = `Présents : ${[...cur, ...ajout].join(", ")}`;
    jnEcrire(x, L.join("\n")); render();
  }

  function jnGenererActions(p, x) {
    const J = jnLire(x.texte); const A = J.actions.filter(a => !a.fait).map(a => ({ ...a, ...jnAction(p, a.brut, x.date) }));
    if (!A.length) { toast("✋ Aucune action à créer : écris-les sous « Actions : », une par ligne"); return; }
    const nums = p.planning ? numerosCopil(p.planning) : new Map();
    const reus = [...new Map([...jnReusDuJour(p, x.date), ...(x.crs || []).map(c => p.planning?.reunions.find(r => r.id === c.reu)).filter(Boolean)].map(r => [r.id, r])).values()];
    const defaut = (x.crs || []).length ? "reunion:" + x.crs[x.crs.length - 1].reu : "libre";
    const cls = (v, ok) => v && ok ? "jn-ok" : "jn-verif";
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">☑️ ${nbTxt(A.length, "action trouvée", "actions trouvées")} dans la note</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="jn-act-tete"><span></span><span>Action</span><span>Qui</span><span>Échéance</span></div>
        ${A.map((a, k) => `<div class="jn-act-ligne"><input type="checkbox" data-jk="${k}" checked aria-label="Créer cette action"><input class="inp" data-jt="${k}" value="${esc(a.texte)}"><input class="inp ${cls(a.qui, a.quiOk)}" data-jq="${k}" list="dlPersonnes" value="${esc(a.qui)}" placeholder="Qui ?"><input class="inp ${cls(a.echeance, true)}" type="date" data-jd="${k}" value="${a.echeance}"></div>`).join("")}
        <div class="aide">Vert = reconnu ; ocre = à vérifier (personne hors fiche d'identité, ou pas d'échéance). Décoche une ligne pour ne pas la créer.</div>
        <div class="field" style="margin-top:10px"><label>Rattacher à</label><select id="jnSrc"><option value="libre">Journal du ${fmtDate(x.date)}</option>${reus.map(r => `<option value="reunion:${r.id}" ${defaut === "reunion:" + r.id ? "selected" : ""}>Réunion « ${esc(titreReu(r, nums))} »</option>`).join("")}</select></div>
      </div>
      <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="jnActOk">Créer les actions</button></div></div>`);
    const maj = () => { const n = $$("#modal [data-jk]").filter(c => c.checked).length; $("#jnActOk").textContent = n ? `Créer ${nbTxt(n, "action", "actions")}` : "Aucune action cochée"; $("#jnActOk").disabled = !n; };
    $$("#modal [data-jk]").forEach(c => c.addEventListener("change", maj)); maj();
    $("#jnActOk").onclick = () => {
      const src = $("#jnSrc").value; const L = jnLire(x.texte).lignes; let n = 0;
      A.forEach((a, k) => {
        if (!$(`#modal [data-jk="${k}"]`).checked) return; const texte = $(`#modal [data-jt="${k}"]`).value.trim(); if (!texte) return;
        const ac = ajouterAction(p, { texte, responsable: $(`#modal [data-jq="${k}"]`).value.trim(), echeance: $(`#modal [data-jd="${k}"]`).value, source: src });
        ac.jn = x.id; if (src === "libre") ac.notes = `Issue du journal de bord du ${fmtDate(x.date)}`;
        L[a.i] = L[a.i].replace(/\s+$/, "") + " " + JN_FAIT; n++;
      });
      jnEcrire(x, L.join("\n")); closeModal(); render(); toast(`☑️ ${nbTxt(n, "action créée", "actions créées")} dans Mes actions`);
    };
  }

  function jnTransformer(p, x) {
    const libres = jnLire(x.texte).blocs.filter(b => b.crLigne == null);
    if (!libres.length) { toast("✋ Commence par « Formater pour un CR »"); return; }
    const nums = p.planning ? numerosCopil(p.planning) : new Map();
    const lire = b => {
      const date = jnDate(b.champs.jour || "", x.date) || x.date;
      const noms = (b.champs.presents || "").split(/[,;]|\s+et\s+/).map(s => s.trim()).filter(Boolean).map(n => jnPersonne(p, n));
      const acts = b.actions.map(a => ({ ...a, ...jnAction(p, a.brut, x.date) }));
      return { date, noms, acts, lieu: b.champs.lieu || "", titre: b.champs.reunion || "" };
    };
    const dessiner = (bi, rid) => {
      const b = libres[bi]; const d = lire(b); const reus = jnReusDuJour(p, d.date);
      if (rid === undefined) rid = (reus.find(r => d.titre && jnNorm(titreReu(r, nums)) === jnNorm(d.titre)) || reus[0])?.id || "";
      const r = reus.find(y => y.id === rid);
      const ok = d.noms.filter(n => n.ok), autres = d.noms.filter(n => !n.ok);
      const invites = r ? (r.participants || participantsDefaut(p, r)) : [];
      const nonCites = invites.filter(id => !ok.some(n => n.iid === id)).map(id => p.interlocuteurs.find(i => i.id === id)).filter(Boolean).map(i => personne(i.personneId)?.nom || "?");
      const dejaA = d.acts.filter(a => a.fait).length;
      const kv = (k, v) => `<div class="jn-kv"><span>${k}</span><span>${v}</span></div>`;
      const h = new Date();
      openModal(`
        <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">📄 Transformer en compte rendu</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
        <div class="modal-body">
          ${libres.length > 1 ? `<div class="field"><label>Bloc de la note</label><select id="jnBloc">${libres.map((y, i) => `<option value="${i}" ${i === bi ? "selected" : ""}>${esc(y.champs.reunion || `Compte rendu n° ${i + 1}`)}</option>`).join("")}</select></div>` : ""}
          <div class="field"><label>Réunion</label><select id="jnReu">${reus.map(y => `<option value="${y.id}" ${y.id === rid ? "selected" : ""}>Compléter « ${esc(titreReu(y, nums))} », prévue ce jour à ${heureOk(y.heure).replace(":", "h")}</option>`).join("")}<option value="" ${!rid ? "selected" : ""}>Nouvelle réunion</option></select></div>
          ${r ? "" : `<div class="three"><div class="field"><label>Nom de la réunion</label><input type="text" id="jnTitre" value="${esc(d.titre)}" placeholder="Ex : Point recette"></div><div class="field"><label>Date</label><input type="date" id="jnDateCR" value="${d.date}"></div><div class="field"><label>Heure</label><input type="text" id="jnHeure" value="${String(h.getHours()).padStart(2, "0")}:00"></div></div>`}
          <div class="jn-recap">
            ${kv("Lieu", d.lieu ? esc(d.lieu) : `<span class="muted">non renseigné</span>`)}
            ${kv("Présents", d.noms.length ? ok.map(n => `<span class="jn-chip ok">${esc(n.nom)}</span>`).join("") + autres.map(n => `<span class="jn-chip verif">${esc(n.nom)}</span>`).join("") + (autres.length ? `<span class="muted jn-mini">hors fiche d'identité : iront dans « Autres participants »</span>` : "") : `<span class="muted">aucun nom sous « Présents »</span>`)}
            ${nonCites.length ? kv("Non cités", `${esc(nonCites.join(", "))} <span class="muted jn-mini">(invités, laissés sans statut)</span>`) : ""}
            ${kv("Points abordés", b.points.length ? nbTxt(b.points.length, "point", "points") : `<span class="muted">aucun</span>`)}
            ${kv("Décisions", b.decisions.length ? `${nbTxt(b.decisions.length, "décision", "décisions")}, ajoutées au journal des décisions` : `<span class="muted">aucune</span>`)}
            ${kv("Actions", d.acts.length ? `${nbTxt(d.acts.length, "action", "actions")} rattachées à la réunion${dejaA ? ` <span class="muted jn-mini">dont ${dejaA} déjà créée(s) : reliées, pas dupliquées</span>` : ""}` : `<span class="muted">aucune</span>`)}
          </div>
        </div>
        <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="jnCrOk">Créer le compte rendu</button></div></div>`);
      $("#jnBloc")?.addEventListener("change", e => dessiner(+e.target.value));
      $("#jnReu").addEventListener("change", e => dessiner(bi, e.target.value));
      $("#jnCrOk").onclick = () => {
        const pl = conteneurReunions(p); let reu = r && pl.reunions.find(y => y.id === r.id);
        const ids = [...new Set(ok.map(n => n.iid))];
        if (!reu) {
          const titre = $("#jnTitre").value.trim(); if (!titre) { $("#jnTitre").focus(); toast("✋ Donne un nom à la réunion"); return; }
          const date = $("#jnDateCR").value || d.date;
          reu = { id: uid(), auto: false, horsPlanning: true, type: "libre", date, dateInitiale: date, heure: heureOk($("#jnHeure").value), duree: 60, titre, notes: "", annulee: false, verrou: false };
          if (ids.length) reu.participants = ids;
          pl.reunions.push(reu);
        } else if (ids.length) { const cur = reu.participants || participantsDefaut(p, reu); if (ids.some(i => !cur.includes(i))) reu.participants = [...new Set([...cur, ...ids])]; }
        if (d.lieu) reu.lieu = d.lieu;
        const cr = crDe(p, reu);
        if (d.noms.length) { (reu.participants || participantsDefaut(p, reu)).forEach(id => { cr.presence[id] = ids.includes(id) ? "present" : cr.presence[id] === "excuse" ? "excuse" : ""; }); }
        if (autres.length) cr.autres = [...lignes((cr.autres || "").replace(/,/g, "\n")), ...autres.map(n => n.nom)].filter((v, i, a) => a.indexOf(v) === i).join(", ");
        if (b.points.length) {
          const pris = new Set();
          b.points.forEach(pt => { const e = cr.points.find(c => !pris.has(c.id) && jnNorm(c.titre) === jnNorm(pt.titre));
            if (e) { pris.add(e.id); e.notes = [e.notes, pt.notes].filter(s => (s || "").trim()).join("\n"); } else { const n = { id: uid(), titre: pt.titre, notes: pt.notes }; cr.points.push(n); pris.add(n.id); } });
          cr.points = cr.points.filter(c => pris.has(c.id) || (c.notes || "").trim() || c.captures?.length);
        }
        b.decisions.forEach(dc => { const [titre, qui = ""] = dc.brut.split(/\s+·\s+/); if (titre && !decisionsReu(p, reu).some(y => jnNorm(y.titre) === jnNorm(titre)))
          p.decisions.push({ id: uid(), titre: titre.trim(), statut: "validee", date: reu.date, instance: reu.id, decideur: qui.trim(), description: "", impacts: [], risques: [], creeLe: today() }); });
        const L = jnLire(x.texte).lignes;
        d.acts.forEach(a => {
          if (a.fait) { const ac = p.actions.find(y => y.jn === x.id && jnNorm(y.texte) === jnNorm(a.texte)); if (ac) { ac.source = { type: "reunion", id: reu.id }; if (/^Issue du journal/.test(ac.notes || "")) ac.notes = ""; } return; }
          const ac = ajouterAction(p, { texte: a.texte, responsable: a.qui, echeance: a.echeance, source: "reunion:" + reu.id }); ac.jn = x.id;
          L[a.i] = L[a.i].replace(/\s+$/, "") + " " + JN_FAIT;
        });
        L.splice(b.debut + 1, 0, `CR créé : ${titreReu(reu, numerosCopil(pl))} du ${fmtDate(reu.date)}`);
        x.crs = [...(x.crs || []), { reu: reu.id }]; jnEcrire(x, L.join("\n"));
        closeModal(); allerA("projet", "cr"); ui.crSel = reu.id; render(); window.scrollTo(0, 0); toast("📄 Compte rendu créé : relis-le, puis copie-le pour le diffuser");
      };
    };
    dessiner(libres.length - 1);
  }
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !el.dataset.act.startsWith("jn-")) return;
    const { act, id } = el.dataset; if (!["jn-formater", "jn-actions", "jn-transformer", "jn-pres", "jn-ouvrir-cr"].includes(act)) return;
    const p = proj(); if (!p) return;
    if (act === "jn-ouvrir-cr") { const r = p.planning?.reunions.find(y => y.id === id); if (!r) return; allerA("projet", "cr"); ui.crSel = r.id; crDe(p, r); save(); render(); window.scrollTo(0, 0); return; }
    const x = jnNote(p, id); if (!x) return;
    if (act === "jn-formater") jnFormater(p, x);
    else if (act === "jn-actions") jnGenererActions(p, x);
    else if (act === "jn-transformer") jnTransformer(p, x);
    else if (act === "jn-pres") jnAjouterPresent(p, x, el.dataset.v);
  });
  document.addEventListener("input", e => {
    const id = e.target.dataset?.jnTxt; if (!id) return; const p = proj(); const x = p && jnNote(p, id); if (!x) return;
    const tx = { ...x, texte: e.target.value };
    const b = $(`[data-jn-barre="${id}"]`); if (b) { const h = jnBarre(p, tx); if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; if (estEss()) esSansEmojis(b); } }
    const z = $(`[data-jn-puces="${id}"]`); if (z) { const h = jnPuces(p, tx); if (z.dataset.h !== h) { z.dataset.h = h; z.innerHTML = h; } }
  });

  // ─────────────── 🚀 Plan de mise en production : fenêtre, intervenants, déroulé heure par heure
  function mepDe(p) {
    const M = p.mep = p.mep || {};
    M.intervenants = M.intervenants || []; M.taches = M.taches || [];
    ["jalonId", "debut", "fin", "nonRetour", "hypercareFin", "retour", "comm"].forEach(k => { if (M[k] == null) M[k] = ""; });
    return M;
  }
  const jalonDeMep = p => { const M = mepDe(p); return (M.jalonId && p.planning?.jalons?.find(j => j.id === M.jalonId)) || jalonMEP(p); };
  const STATUTS_MEP = { "": ["⚪", "À faire"], encours: ["⏳", "En cours"], fait: ["✅", "Fait"], ko: ["❌", "Problème"] };
  const tachesMep = M => M.taches.slice().sort((a, b) => (a.date || "9").localeCompare(b.date || "9") || heureOk(a.heure).localeCompare(heureOk(b.heure)));
  const nomInterv = (M, id) => M.intervenants.find(x => x.id === id)?.nom || "";
  // [jours ouvrés par rapport au jour J, heure, durée (min), tâche, point de décision ?]
  const DEROULE_TYPE = [
    [-10, "09:00", 30, "Geler les changements (code, paramétrage) jusqu'à la bascule"],
    [-5, "10:00", 30, "Envoyer la communication de mise en production aux utilisateurs"],
    [-3, "14:00", 120, "Répétition de la bascule (à blanc), vérification des accès de production"],
    [-1, "17:00", 60, "Sauvegarde complète de l'existant"],
    [0, "08:00", 15, "Go final : équipe présente, prérequis vérifiés", true],
    [0, "08:30", 30, "Mise en maintenance de l'ancien système, message aux utilisateurs"],
    [0, "09:00", 120, "Déploiement de la nouvelle version"],
    [0, "11:00", 120, "Reprise des données et contrôles de réconciliation"],
    [0, "13:30", 60, "Tests de vérification par l'équipe projet"],
    [0, "14:30", 15, "Point de non-retour : on ouvre ou on revient en arrière ?", true],
    [0, "15:00", 90, "Tests par les utilisateurs clés"],
    [0, "17:00", 30, "Ouverture aux utilisateurs et communication de lancement"],
    [1, "09:00", 30, "Point hypercare quotidien : incidents, questions, décisions"],
    [5, "16:00", 60, "Bilan de la première semaine"],
  ];
  function vueMep(p) {
    const M = mepDe(p); const j = jalonDeMep(p); const J = j?.date || ""; const t = today(); const T = tachesMep(M);
    const V = p.gonogo?.verdict ? VERDICTS_GNG[p.gonogo.verdict.v] : null;
    const nbF = T.filter(x => x.statut === "fait").length, nbKo = T.filter(x => x.statut === "ko").length;
    const optI = sel => `<option value="">—</option>${M.intervenants.map(x => `<option value="${x.id}" ${x.id === sel ? "selected" : ""}>${esc(x.nom || "?")}</option>`).join("")}`;
    const ligne = x => `<tr class="${x.decision ? "mep-dec" : ""} ${x.date === t ? "mep-auj" : ""} ${x.statut === "fait" ? "mep-fait" : ""}">
        <td><input type="date" class="inp" data-mept="${x.id}" data-k="date" value="${esc(x.date)}"></td>
        <td><input class="inp mep-h" data-mept="${x.id}" data-k="heure" value="${esc(x.heure)}" placeholder="09:00"></td>
        <td><input class="inp mep-d" data-mept="${x.id}" data-k="duree" value="${esc(x.duree)}" inputmode="numeric" title="Durée en minutes"></td>
        <td><div class="row" style="flex-wrap:nowrap;gap:4px">${x.decision ? `<span title="Point de décision">🚦</span>` : ""}<input class="inp" data-mept="${x.id}" data-k="lib" value="${esc(x.lib)}" placeholder="Tâche"></div></td>
        <td><select class="inp" data-mept="${x.id}" data-k="qui">${optI(x.qui)}</select></td>
        <td class="mep-st">${Object.entries(STATUTS_MEP).map(([k, [e, l]]) => `<button class="chip ${(x.statut || "") === k ? "on" : ""}" data-act="mep-st" data-id="${x.id}" data-v="${k}" title="${l}">${e}</button>`).join("")}</td>
        <td><input class="inp" data-mept="${x.id}" data-k="com" value="${esc(x.com || "")}" placeholder="Commentaire"></td>
        <td class="cp-tools"><button class="x-btn" data-act="mep-suppr" data-id="${x.id}" title="Supprimer">✕</button></td></tr>`;
    const groupes = J ? [["⏮️ Avant la bascule", T.filter(x => x.date && x.date < J)], [`🚀 Jour J · ${fmtLong(J)}`, T.filter(x => x.date === J || !x.date)], ["🛟 Après : hypercare", T.filter(x => x.date > J)]] : [["Déroulé", T]];
    const champ = (k, lib, type = "datetime-local", aide = "") => `<div class="field"><label>${lib}</label><input class="inp" type="${type}" data-mepf="${k}" value="${esc(M[k])}">${aide ? `<div class="aide">${aide}</div>` : ""}</div>`;
    const J_ = J ? diffJ(t, J) : null;
    return `<div class="toolbar cp-tools"><h2 style="margin:0">🚀 Plan de mise en production</h2>
        <select class="inp" style="max-width:280px" data-mepf="jalonId" title="Jalon de mise en production"><option value="">${j ? `◆ ${esc(j.nom)} (détecté)` : "Choisir le jalon de mise en production"}</option>${(p.planning?.jalons || []).filter(x => x.date).map(x => `<option value="${x.id}" ${x.id === M.jalonId ? "selected" : ""}>◆ ${esc(x.nom)} · ${fmtJM(x.date)}</option>`).join("")}</select>
        ${V ? `<span class="pill ${V.cls}">${V.emoji} ${V.nom}</span>` : `<span class="pill soft clic" data-act="pl-vue" data-id="gonogo">🚦 Go / No-Go à prononcer</span>`}
        <span class="spacer"></span><button class="btn ghost small" data-act="tpl-apercu" data-id="mep">🧩 Template</button><button class="btn ghost small" data-act="mep-imprimer">🖨️ Imprimer</button><button class="btn ghost small" data-act="mep-csv">📊 CSV</button><button class="btn small" data-act="capture">⛶ Mode capture</button></div>
      <p class="aide-i">Le Go / No-Go dit « on y va » ; ce plan dit comment : qui fait quoi, à quelle heure, le point de non-retour et le retour arrière. Le jour J, coche les étapes au fur et à mesure : elles apparaissent aussi dans « À faire aujourd'hui ».</p>
      <div class="mini-kpis mep-kpis"><div><b>${J ? (J_ > 0 ? `J-${J_}` : J_ === 0 ? "Jour J" : `J+${-J_}`) : "—"}</b><span>${J ? fmtDate(J) : "pas de date de mise en production"}</span></div>
        <div><b>${nbF} / ${T.length}</b><span>étapes faites</span></div><div class="${nbKo ? "danger" : ""}"><b>${nbKo}</b><span>problème${pl_(nbKo)}</span></div>
        <div><b>${M.intervenants.length}</b><span>intervenant${pl_(M.intervenants.length)}${M.intervenants.some(x => x.astreinte) ? ` · ${M.intervenants.filter(x => x.astreinte).length} d'astreinte` : ""}</span></div></div>
      <section class="panel"><h3>🕒 Fenêtre de bascule</h3><div class="mep-fenetre">${champ("debut", "Début de la bascule")}${champ("nonRetour", "Point de non-retour", "datetime-local", "Après ce moment, on ne revient plus en arrière.")}${champ("fin", "Fin prévue (ouverture aux utilisateurs)")}${champ("hypercareFin", "Fin de l'hypercare", "date", "Support renforcé après l'ouverture.")}</div></section>
      <section class="panel"><div class="row" style="margin-bottom:8px"><h3 style="margin:0">👥 Intervenants</h3><span class="spacer"></span>
          <button class="btn ghost small cp-tools" data-act="mep-equipe">＋ Depuis l'équipe projet</button><button class="btn ghost small cp-tools" data-act="mep-interv">＋ Intervenant</button></div>
        ${M.intervenants.length ? `<div class="l8-scroll"><table class="l8-table"><thead><tr><th>Nom</th><th>Rôle pendant la bascule</th><th>Organisation</th><th>Téléphone</th><th>E-mail</th><th title="Joignable en dehors des heures ouvrées">Astreinte</th><th></th></tr></thead><tbody>
          ${M.intervenants.map(x => `<tr>${["nom", "role", "orga", "tel", "email"].map(k => `<td><input class="inp" data-mepi="${x.id}" data-k="${k}" value="${esc(x[k] || "")}"${k === "nom" ? ` list="dlPersonnes"` : ""}></td>`).join("")}
            <td style="text-align:center"><input type="checkbox" data-mepi="${x.id}" data-k="astreinte" ${x.astreinte ? "checked" : ""}></td><td class="cp-tools"><button class="x-btn" data-act="mep-interv-suppr" data-id="${x.id}" title="Retirer">✕</button></td></tr>`).join("")}</tbody></table></div>`
          : `<p class="muted" style="margin:0">Qui est mobilisé pour la bascule : équipe projet, éditeur, exploitation, utilisateurs clés pour les tests, support.</p>`}</section>
      <section class="panel"><div class="row" style="margin-bottom:8px"><h3 style="margin:0">📋 Déroulé heure par heure</h3><span class="spacer"></span>
          ${J && !T.length ? `<button class="btn small cp-tools" data-act="mep-type">✨ Partir d'un déroulé type</button>` : ""}<button class="btn ghost small cp-tools" data-act="mep-tache" data-dec="1">＋ Point de décision</button><button class="btn ghost small cp-tools" data-act="mep-tache">＋ Étape</button></div>
        ${T.length ? `<div class="l8-scroll"><table class="l8-table mep-table"><thead><tr><th>Date</th><th>Heure</th><th title="minutes">Durée</th><th>Étape</th><th>Qui</th><th>Statut</th><th>Commentaire</th><th></th></tr></thead>
          ${groupes.filter(([, L]) => L.length).map(([nom, L]) => `<tbody><tr class="mep-groupe"><td colspan="8">${nom}</td></tr>${L.map(ligne).join("")}</tbody>`).join("")}</table></div>`
          : `<p class="muted" style="margin:0">${J ? "Aucune étape pour l'instant : pars du déroulé type (14 étapes, du gel des changements au bilan de la première semaine) et adapte-le." : "Choisis d'abord le jalon de mise en production (en haut), ou ajoute les étapes une par une."}</p>`}</section>
      <div class="two"><section class="panel"><h3>↩️ Retour arrière</h3><textarea class="inp" rows="5" data-mepf="retour" placeholder="Dans quels cas on revient en arrière, qui décide, comment (restauration de la sauvegarde, réactivation de l'ancien système), combien de temps ça prend.">${esc(M.retour)}</textarea></section>
        <section class="panel"><h3>📣 Communication</h3><textarea class="inp" rows="5" data-mepf="comm" placeholder="Qui prévenir, quand, par quel canal : annonce aux utilisateurs, message de maintenance, message d'ouverture, contacts du support.">${esc(M.comm)}</textarea></section></div>`;
  }
  function htmlImpressionMep(p) {
    const M = mepDe(p); const j = jalonDeMep(p);
    const champ = (lib, v) => v ? `<p><b>${lib} :</b> ${esc(String(v).replace("T", " à "))}</p>` : "";
    return `<h1>🚀 Plan de mise en production · ${esc(p.nom)}</h1>${j ? `<p><b>Mise en production :</b> ${esc(j.nom)} · ${fmtLong(j.date)}</p>` : ""}
      ${champ("Début de la bascule", M.debut)}${champ("Point de non-retour", M.nonRetour)}${champ("Fin prévue", M.fin)}${M.hypercareFin ? champ("Fin de l'hypercare", fmtDate(M.hypercareFin)) : ""}
      <h2>Intervenants</h2><table class="l8-table imp"><tr><th>Nom</th><th>Rôle</th><th>Organisation</th><th>Téléphone</th><th>E-mail</th><th>Astreinte</th></tr>${M.intervenants.map(x => `<tr><td>${esc(x.nom)}</td><td>${esc(x.role || "")}</td><td>${esc(x.orga || "")}</td><td>${esc(x.tel || "")}</td><td>${esc(x.email || "")}</td><td>${x.astreinte ? "oui" : ""}</td></tr>`).join("")}</table>
      <h2>Déroulé</h2><table class="l8-table imp"><tr><th>Date</th><th>Heure</th><th>Durée</th><th>Étape</th><th>Qui</th><th>Fait</th></tr>${tachesMep(M).map(x => `<tr><td>${fmtJM(x.date)}</td><td>${esc(x.heure || "")}</td><td>${x.duree ? esc(x.duree) + " min" : ""}</td><td>${x.decision ? "🚦 " : ""}${esc(x.lib)}</td><td>${esc(nomInterv(M, x.qui))}</td><td>☐</td></tr>`).join("")}</table>
      ${M.retour ? `<h2>Retour arrière</h2><p>${texteHtml(M.retour)}</p>` : ""}${M.comm ? `<h2>Communication</h2><p>${texteHtml(M.comm)}</p>` : ""}`;
  }

  // ─────────────── 🧪 Tests & anomalies (facultatif : peut être géré dans un autre outil ou dans le backlog)
  function qualiteDe(p) {
    const Q = p.qualite = p.qualite || {};
    Q.tests = Object.assign({ mode: "ici", outil: "", lien: "" }, Q.tests || {}); Q.tests.resume = Object.assign({ total: "", joues: "", ok: "", ko: "", majLe: "" }, Q.tests.resume || {});
    Q.anomalies = Object.assign({ mode: "ici", outil: "", lien: "" }, Q.anomalies || {});
    Q.campagnes = Q.campagnes || []; Q.cas = Q.cas || []; Q.anos = Q.anos || [];
    return Q;
  }
  const ST_CAS = { "": ["⚪", "Non joué"], ok: ["✅", "OK"], ko: ["❌", "KO"], bloque: ["⛔", "Bloqué"] };
  const GRAV_ANO = { bloquante: ["Bloquante", "danger"], majeure: ["Majeure", "warn"], mineure: ["Mineure", "soft"] };
  const ST_ANO = { nouvelle: "🆕 Nouvelle", encours: "🛠️ En correction", corrigee: "🔎 Corrigée, à vérifier", fermee: "✅ Fermée", reportee: "📦 Reportée au prochain lot", rejetee: "🚫 Rejetée" };
  const ENV_ANO = ["Recette", "Préproduction", "Production"];
  const anoOuverte = a => ["nouvelle", "encours", "corrigee"].includes(a.statut);
  const anosAuto = p => moduleActif(p, "qualite") && qualiteDe(p).anomalies.mode === "ici" && qualiteDe(p).anos.length > 0;
  function anosVersGNG(p) { // le Go / No-Go reprend le compteur d'anomalies quand elles sont suivies ici
    if (!anosAuto(p) || !p.gonogo) return;
    const O = qualiteDe(p).anos.filter(anoOuverte); const g = p.gonogo;
    let chg = false;
    ["bloquante", "majeure", "mineure"].forEach(k => { const v = String(O.filter(a => a.gravite === k).length); if (g.anomalies[k + "s"] !== v) { g.anomalies[k + "s"] = v; chg = true; } });
    if (chg || !g.anomalies.majLe) g.anomalies.majLe = today();
  }
  const modeQa = (k, modes) => `<div class="seg4 qa-mode cp-tools">${modes.map(([v, l]) => `<button class="${qualiteDe(proj())[k].mode === v ? "on" : ""}" data-act="qa-mode" data-k="${k}" data-v="${v}">${l}</button>`).join("")}</div>`;
  const blocOutilExterne = (k, ex) => { const C = qualiteDe(proj())[k];
    return `<section class="panel"><div class="two"><div class="field"><label>Outil</label><input class="inp" data-qaf="${k}" data-k="outil" value="${esc(C.outil)}" placeholder="${ex}"></div>
      <div class="field"><label>Lien</label><input class="inp" data-qaf="${k}" data-k="lien" value="${esc(C.lien)}" placeholder="https://…"></div></div>
      ${C.lien ? `<a class="btn" href="${esc(urlOk(C.lien))}" target="_blank" rel="noopener">Ouvrir ${esc(C.outil || "l'outil")} ↗</a>` : ""}</section>`; };
  function vueQualite() { const p = proj(); return ui.vueQa === "anomalies" ? vueAnomalies(p) : vueTests(p); }
  function vueTests(p) {
    const Q = qualiteDe(p); const C = Q.tests;
    const tete = `<div class="toolbar cp-tools"><h2 style="margin:0">🧪 Tests</h2><span class="spacer"></span>${C.mode === "ici" ? `<button class="btn ghost small" data-act="im-ouvrir" data-id="tests">📥 Importer (Squash, Excel)</button><button class="btn ghost small" data-act="qa-coller">📋 Coller une liste</button><button class="btn ghost small" data-act="qa-csv-cas">📊 CSV</button><button class="btn small" data-act="qa-cas">＋ Cas de test</button>` : ""}</div>
      ${modeQa("tests", [["ici", "📋 Suivis ici"], ["externe", "🔗 Dans un autre outil (Squash, Xray…)"]])}`;
    if (C.mode === "externe") { const R = C.resume;
      return tete + `<p class="aide-i">Les cas de test et les campagnes vivent dans votre outil de test. Gardez ici le lien, et reportez le résumé avant chaque point d'avancement ou copil.</p>${blocOutilExterne("tests", "Ex : Squash TM")}
        <section class="panel"><h3>📊 Résumé à date</h3><div class="qa-resume">${[["total", "Cas de test"], ["joues", "Joués"], ["ok", "OK"], ["ko", "KO"]].map(([k, l]) => `<label><input type="number" min="0" class="inp" data-qar="${k}" value="${esc(R[k])}" placeholder="0"><span>${l}</span></label>`).join("")}</div>
        <small class="muted">${R.majLe ? `mis à jour le ${fmtDate(R.majLe)}` : "à reporter depuis l'outil de test"}</small></section>`; }
    const camp = Q.campagnes.find(c => c.id === ui.qaCamp); const L = Q.cas.filter(c => !camp || c.campagneId === camp.id);
    const n = k => L.filter(c => (c.statut || "") === k).length; const joues = L.length - n("");
    const pc = v => L.length ? v / L.length * 100 : 0;
    const ano = id => Q.anos.find(a => a.id === id);
    return tete + `<p class="aide-i">Les cas de test de la recette, regroupés par campagne. Importe-les (avec leurs résultats) depuis Squash ou Excel, ou saisis-les ici. Pendant les tests, clique sur ✅ ❌ ⛔ ; un cas KO peut créer directement une anomalie.</p>
      <div class="row qa-camps"><button class="chip ${!camp ? "on" : ""}" data-act="qa-camp" data-id="">Toutes (${Q.cas.length})</button>${Q.campagnes.map(c => `<button class="chip ${camp?.id === c.id ? "on" : ""}" data-act="qa-camp" data-id="${c.id}">${esc(c.nom)} (${Q.cas.filter(x => x.campagneId === c.id).length})${c.debut ? ` · ${fmtJM(c.debut)}${c.fin ? ` → ${fmtJM(c.fin)}` : ""}` : ""}</button>`).join("")}
        ${camp ? `<span class="link cp-tools" data-act="qa-camp-edit" data-id="${camp.id}">✏️ Modifier</span>` : ""}<span class="link cp-tools" data-act="qa-camp-edit">＋ Campagne</span></div>
      ${L.length ? `<div class="mini-kpis qa-kpis"><div><b>${L.length}</b><span>cas de test</span></div><div><b>${Math.round(pc(joues))} %</b><span>joués (${joues})</span></div><div class="${n("ko") ? "danger" : ""}"><b>${n("ok")} ✅ · ${n("ko")} ❌</b><span>OK · KO</span></div><div><b>${n("bloque")}</b><span>bloqué${pl_(n("bloque"))}</span></div></div>
        <div class="qa-barre" title="OK · KO · bloqués · non joués"><i class="ok" style="width:${pc(n("ok"))}%"></i><i class="ko" style="width:${pc(n("ko"))}%"></i><i class="bl" style="width:${pc(n("bloque"))}%"></i></div>
        <div class="panel" style="padding:0"><div class="l8-scroll"><table class="l8-table"><thead><tr><th>Réf.</th><th>Cas de test</th><th>Campagne</th><th>Testeur</th><th>Résultat</th><th>Joué le</th><th>Anomalie</th></tr></thead><tbody>
          ${L.map(c => { const a = ano(c.anoId); return `<tr><td class="muted">${esc(c.ref || "")}</td><td><span class="clic" data-act="qa-cas" data-id="${c.id}"><b>${esc(c.titre)}</b></span>${c.fonction ? `<div class="muted" style="font-size:.78rem">${esc(c.fonction)}</div>` : ""}</td>
            <td class="muted">${esc(Q.campagnes.find(x => x.id === c.campagneId)?.nom || "")}</td><td>${esc(c.testeur || "")}</td>
            <td class="mep-st">${Object.entries(ST_CAS).map(([k, [e, l]]) => `<button class="chip ${(c.statut || "") === k ? "on" : ""}" data-act="qa-st" data-id="${c.id}" data-v="${k}" title="${l}">${e}</button>`).join("")}</td>
            <td class="muted">${c.joueLe ? fmtJM(c.joueLe) : ""}</td>
            <td>${a ? `<span class="pill ${GRAV_ANO[a.gravite]?.[1] || "soft"} clic" data-act="qa-ano" data-id="${a.id}">A${a.num} · ${esc(ST_ANO[a.statut].split(" ")[0])}</span>` : c.statut === "ko" ? `<button class="btn ghost small cp-tools" data-act="qa-ano-depuis" data-id="${c.id}">＋ Anomalie</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div></div>`
        : `<div class="empty"><span class="big">🧪</span>${camp ? "Aucun cas de test dans cette campagne." : "Aucun cas de test pour l'instant."}<br>Importe-les depuis Squash ou Excel, ajoute-les un par un, ou colle une liste.<div class="row" style="justify-content:center;margin-top:12px"><button class="btn" data-act="im-ouvrir" data-id="tests">📥 Importer</button><button class="btn ghost" data-act="qa-cas">＋ Cas de test</button><button class="btn ghost" data-act="qa-coller">📋 Coller une liste</button></div></div>`}`;
  }
  function vueAnomalies(p) {
    const Q = qualiteDe(p); const C = Q.anomalies;
    const tete = `<div class="toolbar cp-tools"><h2 style="margin:0">🐞 Anomalies</h2><span class="spacer"></span>${C.mode !== "externe" ? `<button class="btn ghost small" data-act="im-ouvrir" data-id="anos">📥 Importer (Jira, ClickUp)</button>` : ""}${C.mode === "ici" ? `<button class="btn ghost small" data-act="qa-csv-ano">📊 CSV</button><button class="btn small" data-act="qa-ano">＋ Anomalie</button>` : ""}</div>
      ${modeQa("anomalies", [["ici", "📋 Suivies ici"], ["backlog", "📈 Dans le backlog"], ["externe", "🔗 Dans un autre outil"]])}`;
    if (C.mode !== "ici") {
      const I = p.backlog?.imports?.slice(-1)[0]; const bugs = I ? I.items.filter(x => /bug|anomal|d[ée]faut|defect|incident/i.test(x.type || "") && x.cat !== "fait") : null;
      const g = gonogoDe(p);
      return tete + `<p class="aide-i">${C.mode === "backlog" ? "Les anomalies sont des éléments du backlog (type Bug ou Anomalie). Reportez le compteur ci-dessous : il alimente le Go / No-Go." : "Les anomalies vivent dans votre outil de suivi. Gardez ici le lien et reportez le compteur : il alimente le Go / No-Go."}</p>
        ${C.mode === "externe" ? blocOutilExterne("anomalies", "Ex : Jira, Mantis, Squash") : ""}
        ${C.mode === "backlog" && bugs ? `<div class="hl-banner" style="--k:#5a9fc9;margin-bottom:12px"><span>📈 Dernier import du backlog (${fmtDate(I.date)}) : <b>${nbTxt(bugs.length, "anomalie ouverte", "anomalies ouvertes")}</b> (éléments de type Bug ou Anomalie non terminés).</span><span class="spacer"></span><span class="link" data-act="module" data-id="backlog">Voir le backlog →</span></div>` : ""}
        <section class="panel"><h3>🐞 Anomalies ouvertes</h3><div class="gng-ano-grid">${[["bloquantes", "Bloquantes", "danger"], ["majeures", "Majeures", "warn"], ["mineures", "Mineures", "soft"]].map(([k, lib, cls]) => `<label class="${cls}"><input type="number" min="0" class="inp" data-gna="${k}" value="${esc(g.anomalies[k])}" placeholder="0"><span>${lib}</span></label>`).join("")}</div>
          <small class="muted">${g.anomalies.majLe ? `mis à jour le ${fmtDate(g.anomalies.majLe)}` : "le même compteur que dans le Go / No-Go"}</small></section>`;
    }
    const O = Q.anos.filter(anoOuverte); const n = k => O.filter(a => a.gravite === k).length;
    const L = Q.anos.filter(a => (ui.qaFiltre !== "ouvertes" || anoOuverte(a)) && (!ui.qaGrav || a.gravite === ui.qaGrav)).sort((a, b) => (anoOuverte(b) - anoOuverte(a)) || ["bloquante", "majeure", "mineure"].indexOf(a.gravite) - ["bloquante", "majeure", "mineure"].indexOf(b.gravite) || b.num - a.num);
    const cas = id => Q.cas.find(c => c.id === id);
    return tete + `<p class="aide-i">Les anomalies trouvées en recette (et après la mise en production). Le compteur des anomalies ouvertes alimente automatiquement le Go / No-Go. Une anomalie non bloquante peut être reportée au backlog du prochain lot (onglet MCO).</p>
      <div class="mini-kpis qa-kpis"><div class="${O.length ? "" : "ok"}"><b>${O.length}</b><span>ouverte${pl_(O.length)}</span></div><div class="${n("bloquante") ? "danger" : ""}"><b>${n("bloquante")}</b><span>bloquante${pl_(n("bloquante"))}</span></div><div><b>${n("majeure")} · ${n("mineure")}</b><span>majeures · mineures</span></div><div><b>${Q.anos.filter(a => a.statut === "corrigee").length}</b><span>à vérifier</span></div></div>
      <div class="row qa-filtres"><button class="chip ${ui.qaFiltre === "ouvertes" ? "on" : ""}" data-act="qa-filtre" data-id="ouvertes">Ouvertes</button><button class="chip ${ui.qaFiltre !== "ouvertes" ? "on" : ""}" data-act="qa-filtre" data-id="toutes">Toutes (${Q.anos.length})</button><span class="muted">·</span>
        <button class="chip ${!ui.qaGrav ? "on" : ""}" data-act="qa-grav" data-id="">Toutes gravités</button>${Object.entries(GRAV_ANO).map(([k, [l]]) => `<button class="chip ${ui.qaGrav === k ? "on" : ""}" data-act="qa-grav" data-id="${k}">${l}</button>`).join("")}</div>
      ${L.length ? `<div class="panel" style="padding:0"><div class="l8-scroll"><table class="l8-table"><thead><tr><th>N°</th><th>Anomalie</th><th>Gravité</th><th>Statut</th><th>Détectée</th><th>Assignée à</th><th>Cas de test</th><th></th></tr></thead><tbody>
        ${L.map(a => `<tr class="${anoOuverte(a) ? "" : "qa-close"}"><td class="muted">A${a.num}</td><td><span class="clic" data-act="qa-ano" data-id="${a.id}"><b>${esc(a.titre)}</b></span>${a.env ? `<div class="muted" style="font-size:.78rem">${esc(a.env)}${a.lien ? ` · ${lienExt(a.lien, "ticket")}` : ""}</div>` : ""}</td>
          <td><span class="pill ${GRAV_ANO[a.gravite]?.[1] || "soft"}">${GRAV_ANO[a.gravite]?.[0] || ""}</span></td>
          <td><select class="inp" data-qa-ano-st="${a.id}">${Object.entries(ST_ANO).map(([k, l]) => `<option value="${k}" ${a.statut === k ? "selected" : ""}>${l}</option>`).join("")}</select></td>
          <td class="muted">${a.detecteeLe ? fmtJM(a.detecteeLe) : ""}${a.par ? ` · ${esc(a.par)}` : ""}</td><td>${esc(a.assigne || "")}</td><td class="muted">${esc(cas(a.casId)?.ref || cas(a.casId)?.titre || "")}</td>
          <td class="cp-tools">${anoOuverte(a) && a.gravite !== "bloquante" ? `<button class="btn ghost small" data-act="qa-ano-lot" data-id="${a.id}" title="Reporter au backlog du prochain lot (MCO)">📦 Prochain lot</button>` : ""}</td></tr>`).join("")}</tbody></table></div></div>`
        : `<div class="empty"><span class="big">🐞</span>${Q.anos.length ? "Aucune anomalie ne correspond au filtre." : "Aucune anomalie enregistrée."}${Q.anos.length ? "" : `<div style="margin-top:12px"><button class="btn" data-act="qa-ano">＋ Anomalie</button></div>`}</div>`}`;
  }
  function ouvrirCas(p, id) {
    const Q = qualiteDe(p); const nouveau = !id;
    const c = nouveau ? { id: uid(), ref: "", titre: "", fonction: "", campagneId: ui.qaCamp || "", testeur: "", etapes: "", attendu: "", statut: "", joueLe: "", commentaire: "", captures: [] } : Q.cas.find(x => x.id === id);
    if (!c) return;
    openModal(`
      <div class="modal-head" style="--c:#2f7d5b"><div class="row"><h2 style="margin:0">🧪 ${nouveau ? "Nouveau cas de test" : "Cas de test"}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="three"><div class="field"><label>Réf.</label><input type="text" id="caRef" value="${esc(c.ref)}" placeholder="Ex : CT-012"></div>
          <div class="field" style="grid-column:span 2"><label>Cas de test *</label><input type="text" id="caTit" value="${esc(c.titre)}" placeholder="Ex : saisir une note de frais avec photo"></div></div>
        <div class="three"><div class="field"><label>Fonction testée</label><input type="text" id="caFon" value="${esc(c.fonction)}"></div>
          <div class="field"><label>Campagne</label><select id="caCamp"><option value="">—</option>${Q.campagnes.map(x => `<option value="${x.id}" ${x.id === c.campagneId ? "selected" : ""}>${esc(x.nom)}</option>`).join("")}</select></div>
          <div class="field"><label>Testeur</label><input type="text" id="caTes" list="dlPersonnes" value="${esc(c.testeur)}"></div></div>
        <div class="two"><div class="field"><label>Étapes</label><textarea id="caEta" rows="4">${esc(c.etapes)}</textarea></div><div class="field"><label>Résultat attendu</label><textarea id="caAtt" rows="4">${esc(c.attendu)}</textarea></div></div>
        <div class="field"><label>Commentaire</label><textarea id="caCom" data-capt="${c.id}">${esc(c.commentaire)}</textarea>${zoneCaptures(c)}</div>
      </div>
      <div class="modal-foot">${!nouveau ? `<button class="btn danger" id="caDel">🗑️ Supprimer</button>` : "<span></span>"}<div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="caOk">Enregistrer</button></div></div>`);
    $("#caOk").onclick = () => {
      const titre = $("#caTit").value.trim(); if (!titre) { $("#caTit").focus(); toast("✋ Décris le cas de test"); return; }
      Object.assign(c, { ref: $("#caRef").value.trim(), titre, fonction: $("#caFon").value.trim(), campagneId: $("#caCamp").value, testeur: $("#caTes").value.trim(), etapes: $("#caEta").value, attendu: $("#caAtt").value, commentaire: $("#caCom").value });
      if (nouveau) Q.cas.push(c); save(); closeModal(); toast(nouveau ? "🧪 Cas de test ajouté" : "✅ Enregistré");
    };
    $("#caDel")?.addEventListener("click", () => { if (!confirm(`Supprimer le cas de test « ${c.titre} » ?`)) return; Q.cas = Q.cas.filter(x => x !== c); save(); closeModal(); toast("🗑️ Cas de test supprimé"); });
  }
  function ouvrirCampagne(p, id) {
    const Q = qualiteDe(p); const nouveau = !id; const c = nouveau ? { id: uid(), nom: "", debut: "", fin: "" } : Q.campagnes.find(x => x.id === id); if (!c) return;
    openModal(`
      <div class="modal-head" style="--c:#2f7d5b"><div class="row"><h2 style="margin:0">🧪 ${nouveau ? "Nouvelle campagne" : "Campagne de test"}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body"><div class="field"><label>Campagne *</label><input type="text" id="cgNom" value="${esc(c.nom)}" placeholder="Ex : Recette fonctionnelle, non-régression, recette utilisateurs"></div>
        <div class="two"><div class="field"><label>Début</label><input type="date" id="cgDeb" value="${esc(c.debut)}"></div><div class="field"><label>Fin</label><input type="date" id="cgFin" value="${esc(c.fin)}"></div></div></div>
      <div class="modal-foot">${!nouveau ? `<button class="btn danger" id="cgDel">🗑️ Supprimer</button>` : "<span></span>"}<div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="cgOk">Enregistrer</button></div></div>`);
    $("#cgOk").onclick = () => { const nom = $("#cgNom").value.trim(); if (!nom) { $("#cgNom").focus(); return; }
      Object.assign(c, { nom, debut: $("#cgDeb").value, fin: $("#cgFin").value }); if (nouveau) { Q.campagnes.push(c); ui.qaCamp = c.id; } save(); closeModal(); };
    $("#cgDel")?.addEventListener("click", () => { if (!confirm(`Supprimer la campagne « ${c.nom} » ? Ses cas de test sont gardés, sans campagne.`)) return; Q.cas.forEach(x => { if (x.campagneId === c.id) x.campagneId = ""; }); Q.campagnes = Q.campagnes.filter(x => x !== c); ui.qaCamp = ""; save(); closeModal(); });
  }
  function collerCas(p) {
    const Q = qualiteDe(p);
    openModal(`
      <div class="modal-head" style="--c:#2f7d5b"><div class="row"><h2 style="margin:0">📋 Coller une liste de cas de test</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body"><div class="aide">Un cas par ligne. Copiez des colonnes depuis Excel dans cet ordre : <b>réf., cas de test, fonction</b> (ou seulement le titre).</div>
        <textarea id="clTxt" rows="10" placeholder="CT-001	Se connecter avec son compte Windows	Connexion&#10;CT-002	Saisir une note de frais avec photo	Saisie"></textarea>
        <div class="field"><label>Campagne</label><select id="clCamp"><option value="">—</option>${Q.campagnes.map(x => `<option value="${x.id}" ${x.id === ui.qaCamp ? "selected" : ""}>${esc(x.nom)}</option>`).join("")}</select></div></div>
      <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="clOk">Ajouter</button></div></div>`);
    $("#clOk").onclick = () => {
      const L = $("#clTxt").value.split(/\r?\n/).map(l => l.split(/\t|;/).map(s => s.trim())).filter(c => c.some(Boolean));
      L.forEach(c => { const [ref, titre, fonction] = c.length === 1 ? ["", c[0], ""] : c; Q.cas.push({ id: uid(), ref, titre: titre || ref, fonction: fonction || "", campagneId: $("#clCamp").value, testeur: "", etapes: "", attendu: "", statut: "", joueLe: "", commentaire: "" }); });
      save(); closeModal(); toast(`🧪 ${nbTxt(L.length, "cas de test ajouté", "cas de test ajoutés")}`);
    };
  }
  function ouvrirAnomalie(p, id, depuisCas) {
    const Q = qualiteDe(p); const nouveau = !id; const cas = depuisCas ? Q.cas.find(x => x.id === depuisCas) : null;
    const a = nouveau ? { id: uid(), num: Q.anos.reduce((n, x) => Math.max(n, x.num || 0), 0) + 1, titre: cas ? `KO : ${cas.titre}` : "", description: "", gravite: "majeure", statut: "nouvelle", env: "Recette", detecteeLe: today(), par: cas?.testeur || "", assigne: "", casId: cas?.id || "", lien: "", corrigeeLe: "", captures: [] } : Q.anos.find(x => x.id === id);
    if (!a) return; let grav = a.gravite;
    openModal(`
      <div class="modal-head" style="--c:#c9605a"><div class="row"><h2 style="margin:0">🐞 ${nouveau ? "Nouvelle anomalie" : `Anomalie A${a.num}`}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="field"><label>Anomalie *</label><input type="text" id="anTit" value="${esc(a.titre)}" placeholder="Ce qui ne marche pas, en une phrase"></div>
        <div class="field"><label>Gravité</label><div class="seg4">${Object.entries(GRAV_ANO).map(([k, [l]]) => `<button class="${grav === k ? "on" : ""}" data-grav="${k}">${l}</button>`).join("")}</div><div class="aide">Bloquante : empêche la mise en production. Majeure : gêne importante, contournement possible. Mineure : gêne légère.</div></div>
        <div class="field"><label>Description (comment la reproduire, ce qui est attendu)</label><textarea id="anDesc" rows="4" data-capt="${a.id}">${esc(a.description)}</textarea>${zoneCaptures(a)}</div>
        <div class="three"><div class="field"><label>Statut</label><select id="anSt">${Object.entries(ST_ANO).map(([k, l]) => `<option value="${k}" ${a.statut === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
          <div class="field"><label>Environnement</label><select id="anEnv">${ENV_ANO.map(e => `<option ${a.env === e ? "selected" : ""}>${e}</option>`).join("")}</select></div>
          <div class="field"><label>Cas de test</label><select id="anCas"><option value="">—</option>${Q.cas.map(x => `<option value="${x.id}" ${x.id === a.casId ? "selected" : ""}>${esc([x.ref, x.titre].filter(Boolean).join(" · "))}</option>`).join("")}</select></div></div>
        <div class="three"><div class="field"><label>Détectée le</label><input type="date" id="anDate" value="${esc(a.detecteeLe)}"></div>
          <div class="field"><label>Par</label><input type="text" id="anPar" list="dlPersonnes" value="${esc(a.par)}"></div>
          <div class="field"><label>Assignée à</label><input type="text" id="anAss" list="dlPersonnes" value="${esc(a.assigne)}"></div></div>
        <div class="field"><label>Lien vers le ticket (éditeur, Jira…)</label><input type="text" id="anLien" value="${esc(a.lien)}" placeholder="https://…"></div>
      </div>
      <div class="modal-foot">${!nouveau ? `<button class="btn danger" id="anDel">🗑️ Supprimer</button>` : "<span></span>"}<div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="anOk">Enregistrer</button></div></div>`);
    $$("#modal [data-grav]").forEach(b => b.onclick = () => { grav = b.dataset.grav; $$("#modal [data-grav]").forEach(y => y.classList.toggle("on", y === b)); });
    $("#anOk").onclick = () => {
      const titre = $("#anTit").value.trim(); if (!titre) { $("#anTit").focus(); toast("✋ Décris l'anomalie"); return; }
      const st = $("#anSt").value; if (["corrigee", "fermee"].includes(st) && !a.corrigeeLe) a.corrigeeLe = today();
      Object.assign(a, { titre, gravite: grav, description: $("#anDesc").value, statut: st, env: $("#anEnv").value, casId: $("#anCas").value, detecteeLe: $("#anDate").value, par: $("#anPar").value.trim(), assigne: $("#anAss").value.trim(), lien: $("#anLien").value.trim() });
      if (nouveau) { Q.anos.push(a); if (cas) cas.anoId = a.id; }
      save(); closeModal(); toast(nouveau ? `🐞 Anomalie A${a.num} enregistrée` : "✅ Enregistré");
    };
    $("#anDel")?.addEventListener("click", () => { if (!confirm(`Supprimer l'anomalie A${a.num} ?`)) return; Q.anos = Q.anos.filter(x => x !== a); Q.cas.forEach(x => { if (x.anoId === a.id) x.anoId = ""; }); save(); closeModal(); toast("🗑️ Anomalie supprimée"); });
  }

  // ─────────────── 🧑‍🏫 Plan de formation : sessions, inscrits, présences, évaluation, ressources
  function formationDe(p) { const F = p.formation = p.formation || {}; F.sessions = F.sessions || []; F.ressources = F.ressources || []; return F; }
  const TYPES_RES = { manuel: ["📗", "Manuel utilisateur"], tuto: ["🎬", "Tutoriel"], faq: ["❓", "FAQ"], autre: ["🔗", "Autre lien"] };
  const presencesASaisir = s => s.date && s.date < today() && s.inscrits?.length && s.inscrits.some(i => i.present == null);
  const moyenne = L => L.length ? L.reduce((n, v) => n + v, 0) / L.length : null;
  const notesSession = s => (s.inscrits || []).map(i => +i.note).filter(v => v > 0);
  const etoiles = v => v == null ? "—" : `${v.toFixed(1).replace(".", ",")} ★`;
  function ressourcesFormation(p) {
    const F = formationDe(p);
    const liv = (p.livrables || []).filter(d => ["manuel", "tuto", "support"].includes(d.cat)).map(d => ({ e: d.cat === "manuel" ? "📗" : d.cat === "tuto" ? "🎬" : "🛟", type: d.cat === "support" ? "autre" : d.cat, titre: d.titre, lien: d.lien, src: "livrable", livId: d.id, statut: d.statut }));
    const tk = mcoDe(p).liens.ticketing ? [{ e: "🎫", titre: "Outil de ticketing (signaler un problème)", lien: mcoDe(p).liens.ticketing, src: "mco" }] : [];
    return [...liv, ...F.ressources.map(r => ({ e: (TYPES_RES[r.type] || TYPES_RES.autre)[0], type: ["manuel", "tuto"].includes(r.type) ? r.type : "autre", titre: r.titre, lien: r.lien, id: r.id })), ...tk];
  }
  function vueFormation() {
    const p = proj(); const F = formationDe(p); const t = today();
    const S = F.sessions.slice().sort((a, b) => (a.date || "9").localeCompare(b.date || "9"));
    const venir = S.filter(s => !s.date || s.date >= t), passees = S.filter(s => s.date && s.date < t).reverse();
    const inscrits = S.reduce((n, s) => n + (s.inscrits?.length || 0), 0);
    const P = passees.flatMap(s => s.inscrits || []).filter(i => i.present != null); const pres = P.filter(i => i.present).length;
    const moy = moyenne(S.flatMap(notesSession));
    const R = ressourcesFormation(p); const RL = R.filter(r => r.lien); const pops = conduiteDe(p).populations;
    const ligneRes = r => `<div class="fm-res-l"><span>${r.e}</span><div class="fm-res-c">${r.lien ? lienExt(r.lien, r.titre) : `<span>${esc(r.titre)}</span>`}${r.src === "livrable" ? `<span class="pill ${STATUTS_DOC[r.statut]?.[1] || "soft"}" style="font-size:.72rem">${STATUTS_DOC[r.statut]?.[0] || ""}</span>${r.lien ? "" : `<span class="link cp-tools" data-act="fm-liv" data-id="${r.livId}">＋ ajouter le lien</span>`}` : r.src === "mco" ? `<span class="muted" style="font-size:.78rem">· depuis l'onglet MCO</span>` : ""}</div>${r.src === "livrable" ? `<button class="x-btn cp-tools" data-act="fm-liv" data-id="${r.livId}" title="Ouvrir le livrable">✏️</button>` : r.id ? `<button class="x-btn cp-tools" data-act="fm-res-suppr" data-id="${r.id}" title="Retirer">✕</button>` : ""}</div>`;
    const carte = s => { const I = s.inscrits || []; const ouvert = ui.fmSel === s.id; const m = moyenne(notesSession(s)); const pass = s.date && s.date < t; const pp = I.filter(i => i.present).length;
      return `<section class="panel fm-session ${ouvert ? "ouvert" : ""}">
        <div class="row fm-tete clic" data-act="fm-ouvrir" data-id="${s.id}"><div class="fm-date"><b>${s.date ? new Date(s.date + "T00:00").getDate() : "?"}</b><span>${s.date ? new Date(s.date + "T00:00").toLocaleDateString(localeTag(), { month: "short" }) : ""}</span></div>
          <div style="flex:1;min-width:0"><h3 style="margin:0">${esc(s.titre)}</h3><div class="muted" style="font-size:.82rem">${[s.date && `${fmtCourt(s.date)}${s.heure ? ` · ${heureOk(s.heure).replace(":", "h")}` : ""}${s.duree ? ` · ${s.duree} min` : ""}`, s.lieu && `📍 ${esc(s.lieu)}`, s.formateur && `🧑‍🏫 ${esc(s.formateur)}`, s.populationId && pops.find(x => x.id === s.populationId) && `👥 ${esc(pops.find(x => x.id === s.populationId).nom)}`].filter(Boolean).join(" · ")}</div></div>
          <span class="pill soft">${I.length}${s.capacite ? ` / ${esc(s.capacite)}` : ""} inscrit${pl_(I.length)}</span>${pass ? `<span class="pill ${presencesASaisir(s) ? "warn" : "ok"}">${presencesASaisir(s) ? "présences à saisir" : `${pp} présent${pl_(pp)}`}</span>` : ""}${m != null ? `<span class="pill soft">${etoiles(m)}</span>` : ""}<span class="muted">${ouvert ? "▴" : "▾"}</span></div>
        ${ouvert ? `<div class="fm-detail">
          <div class="row cp-tools" style="gap:6px;margin-bottom:10px"><button class="btn ghost small" data-act="fm-session" data-id="${s.id}">✏️ Modifier</button><button class="btn ghost small" data-act="fm-convoc" data-id="${s.id}">✉️ Convoquer</button><button class="btn ghost small" data-act="fm-ics" data-id="${s.id}">📅 Outlook</button><button class="btn ghost small" data-act="fm-emarg" data-id="${s.id}">🖨️ Feuille d'émargement</button></div>
          ${I.length ? `<table class="l8-table"><thead><tr><th>Participant</th><th>E-mail</th><th>Présent</th><th>Évaluation</th><th>Commentaire</th><th></th></tr></thead><tbody>${I.map(i => `<tr><td><b>${esc(i.nom)}</b></td><td class="muted">${esc(i.email || "")}</td>
            <td class="mep-st"><button class="chip ${i.present === true ? "on" : ""}" data-act="fm-pres" data-s="${s.id}" data-id="${i.id}" data-v="1" title="Présent">✅</button><button class="chip ${i.present === false ? "on" : ""}" data-act="fm-pres" data-s="${s.id}" data-id="${i.id}" data-v="0" title="Absent">❌</button></td>
            <td><select class="inp" data-fm-note="${s.id}" data-id="${i.id}"><option value="">—</option>${[5, 4, 3, 2, 1].map(n => `<option value="${n}" ${+i.note === n ? "selected" : ""}>${"★".repeat(n)}</option>`).join("")}</select></td>
            <td><input class="inp" data-fm-com="${s.id}" data-id="${i.id}" value="${esc(i.com || "")}" placeholder="Retour du participant"></td><td class="cp-tools"><button class="x-btn" data-act="fm-desinscrire" data-s="${s.id}" data-id="${i.id}" title="Retirer">✕</button></td></tr>`).join("")}</tbody></table>` : `<p class="muted" style="margin:0 0 8px">Aucun inscrit pour l'instant.</p>`}
          <div class="row cp-tools fm-ajout"><textarea class="inp" rows="1" data-fm-ajout="${s.id}" placeholder="Inscrire : un nom par ligne, avec l'e-mail si besoin (Nom <e-mail>). Tu peux coller une liste."></textarea><button class="btn small" data-act="fm-inscrire" data-id="${s.id}">＋ Inscrire</button></div>
          ${s.notes ? `<p class="muted" style="margin:8px 0 0">${texteHtml(s.notes)}</p>` : ""}</div>` : ""}</section>`; };
    return `<div class="toolbar cp-tools"><h2 style="margin:0">🧑‍🏫 Plan de formation</h2><span class="spacer"></span><button class="btn ghost small" data-act="fm-csv">📊 CSV</button><button class="btn small" data-act="fm-session">＋ Session</button><button class="btn small" data-act="capture">⛶ Mode capture</button></div>
      <p class="aide-i">Les sessions de formation des utilisateurs : qui est inscrit, qui était présent, ce qu'ils en ont pensé. Les ressources (manuels, tutos, ticketing) sont à transmettre aux participants avec la convocation.</p>
      <div class="mini-kpis fm-kpis"><div><b>${S.length}</b><span>session${pl_(S.length)} · ${venir.length} à venir</span></div><div><b>${inscrits}</b><span>inscrit${pl_(inscrits)}</span></div>
        <div><b>${P.length ? Math.round(pres / P.length * 100) + " %" : "—"}</b><span>de présence${P.length ? ` (${pres} / ${P.length})` : ""}</span></div><div><b>${etoiles(moy)}</b><span>satisfaction moyenne</span></div></div>
      <section class="panel" data-pli="fm-ress" data-pli-ouvert><div class="row" style="margin-bottom:8px"><h3 style="margin:0">🔗 Ressources pour les utilisateurs</h3><span class="spacer"></span>${RL.length ? `<button class="btn ghost small cp-tools" data-act="fm-copier">📋 Copier les liens</button>` : ""}</div>
        <div class="fm-groupes">${[["manuel", "📗 Manuels utilisateur", "＋ Manuel", "manuel"], ["tuto", "🎬 Tutoriels", "＋ Tutoriel", ""], ["autre", "🔗 FAQ, support et autres liens", "＋ Lien", ""]].map(([k, nom, aj, tpl]) => { const L = R.filter(r => r.type === k);
          return `<div class="fm-groupe"><div class="row fm-g-tete"><b>${nom}</b><span class="spacer"></span><button class="btn ghost small cp-tools" data-act="fm-res" data-id="${k}">${aj}</button></div>
            ${L.length ? L.map(ligneRes).join("") : `<p class="muted" style="margin:2px 0 0;font-size:.85rem">${k === "manuel" ? `Aucun manuel. <span class="link cp-tools" data-act="tpl-apercu" data-id="manuel">🧩 Partir du template</span>` : k === "tuto" ? "Aucun tutoriel : une courte vidéo ou un pas-à-pas illustré par tâche courante." : "FAQ, fiches how-to du support…"}</p>`}</div>`; }).join("")}</div>
        <div class="row" style="margin-top:10px;gap:6px"><span class="muted" style="font-size:.85rem">🎫 Outil de ticketing :</span><input class="inp" style="max-width:360px" data-mcol="ticketing" value="${esc(mcoDe(p).liens.ticketing)}" placeholder="https://… (le même lien que dans l'onglet MCO)"></div>
        <p class="aide-i">Les manuels et tutoriels sont des livrables : ils apparaissent aussi dans Livrables & docs, avec leur statut. Seuls ceux qui ont un lien sont envoyés dans la convocation.</p></section>
      ${S.length ? `${venir.length ? `<h3 class="fm-h">📅 À venir</h3>${venir.map(carte).join("")}` : ""}${passees.length ? `<h3 class="fm-h">✔️ Passées</h3>${passees.map(carte).join("")}` : ""}`
        : `<div class="empty"><span class="big">🧑‍🏫</span>Aucune session de formation planifiée.<div style="margin-top:12px"><button class="btn" data-act="fm-session">＋ Session</button></div></div>`}`;
  }
  function ouvrirSession(p, id) {
    const F = formationDe(p); const nouveau = !id; const pops = conduiteDe(p).populations;
    const s = nouveau ? { id: uid(), titre: "", date: "", heure: "14:00", duree: "90", lieu: "", formateur: "", populationId: "", capacite: "", notes: "", inscrits: [] } : F.sessions.find(x => x.id === id);
    if (!s) return;
    openModal(`
      <div class="modal-head" style="--c:#2f7d5b"><div class="row"><h2 style="margin:0">🧑‍🏫 ${nouveau ? "Nouvelle session" : "Session de formation"}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="field"><label>Session *</label><input type="text" id="fsTit" value="${esc(s.titre)}" placeholder="Ex : Prise en main pour les managers"></div>
        <div class="three"><div class="field"><label>Date</label><input type="date" id="fsDate" value="${esc(s.date)}"></div><div class="field"><label>Heure</label><input type="text" id="fsH" value="${esc(s.heure)}" placeholder="14:00"></div><div class="field"><label>Durée (min)</label><input type="text" id="fsDur" value="${esc(s.duree)}" inputmode="numeric"></div></div>
        <div class="three"><div class="field"><label>Lieu ou lien visio</label><input type="text" id="fsLieu" value="${esc(s.lieu)}"></div><div class="field"><label>Formateur</label><input type="text" id="fsForm" list="dlPersonnes" value="${esc(s.formateur)}"></div><div class="field"><label>Places</label><input type="text" id="fsCap" value="${esc(s.capacite)}" inputmode="numeric"></div></div>
        ${pops.length ? `<div class="field"><label>Population (conduite du changement)</label><select id="fsPop"><option value="">—</option>${pops.map(x => `<option value="${x.id}" ${x.id === s.populationId ? "selected" : ""}>${esc(x.nom)}</option>`).join("")}</select></div>` : ""}
        <div class="field"><label>Notes (programme, prérequis)</label><textarea id="fsNotes" rows="3">${esc(s.notes)}</textarea></div>
      </div>
      <div class="modal-foot">${!nouveau ? `<button class="btn danger" id="fsDel">🗑️ Supprimer</button>` : "<span></span>"}<div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="fsOk">Enregistrer</button></div></div>`);
    $("#fsOk").onclick = () => {
      const titre = $("#fsTit").value.trim(); if (!titre) { $("#fsTit").focus(); toast("✋ Nomme la session"); return; }
      Object.assign(s, { titre, date: $("#fsDate").value, heure: $("#fsH").value.trim(), duree: $("#fsDur").value.trim(), lieu: $("#fsLieu").value.trim(), formateur: $("#fsForm").value.trim(), capacite: $("#fsCap").value.trim(), populationId: $("#fsPop")?.value || "", notes: $("#fsNotes").value });
      if (nouveau) { F.sessions.push(s); ui.fmSel = s.id; } save(); closeModal(); toast(nouveau ? "🧑‍🏫 Session ajoutée" : "✅ Enregistré");
    };
    $("#fsDel")?.addEventListener("click", () => { if (!confirm(`Supprimer la session « ${s.titre} » et ses ${s.inscrits.length} inscrit(s) ?`)) return; F.sessions = F.sessions.filter(x => x !== s); save(); closeModal(); toast("🗑️ Session supprimée"); });
  }
  function ouvrirRessource(p, type0 = "autre") {
    openModal(`
      <div class="modal-head" style="--c:#2f7d5b"><div class="row"><h2 style="margin:0">🔗 Nouvelle ressource</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body"><div class="two"><div class="field"><label>Type</label><select id="frType">${Object.entries(TYPES_RES).map(([k, [e, l]]) => `<option value="${k}" ${k === type0 ? "selected" : ""}>${e} ${l}</option>`).join("")}</select></div><div class="field"><label>Titre *</label><input type="text" id="frTit" placeholder="Ex : Guide de démarrage"></div></div>
        <div class="field"><label>Lien</label><input type="text" id="frLien" placeholder="https://… (SharePoint, intranet, vidéo…)"></div>
        <div class="aide">Un manuel ou un tutoriel est aussi ajouté aux <b>Livrables & docs</b> (statut « Diffusé » s'il a un lien, sinon « À produire »).</div></div>
      <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="frOk">Ajouter</button></div></div>`);
    $("#frOk").onclick = () => { const titre = $("#frTit").value.trim(), lien = $("#frLien").value.trim(), type = $("#frType").value;
      if (!titre) { toast("✋ Donne un titre"); return; }
      if (["manuel", "tuto"].includes(type)) { livrablesDe(p).push({ id: uid(), titre, cat: type, statut: lien ? "diffuse" : "afaire", responsable: "", valideur: "", echeance: "", version: "", lien, jalonId: "", notes: "", fichier: null }); save(); closeModal(); toast(type === "manuel" ? "📗 Manuel ajouté (aussi dans Livrables & docs)" : "🎬 Tutoriel ajouté (aussi dans Livrables & docs)"); return; }
      if (!lien) { toast("✋ Indique le lien"); return; }
      formationDe(p).ressources.push({ id: uid(), type, titre, lien }); save(); closeModal(); toast("🔗 Ressource ajoutée"); };
  }
  function inscrire(p, s, texte) {
    const L = texte.split(/\r?\n/).map(l => l.trim()).filter(Boolean); let n = 0;
    L.forEach(l => {
      let nom = l, email = "";
      const m = l.match(/^(.*?)\s*<([^>]+)>$/) || l.match(/^(.*?)\s*[;\t]\s*(\S+@\S+)$/);
      if (m) { nom = m[1].trim(); email = m[2].trim(); } else if (/^\S+@\S+$/.test(l)) { email = l; nom = l.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, c => c.toUpperCase()); }
      const pa = S.annuaire.find(x => x.nom.toLowerCase() === nom.toLowerCase()); if (pa && !email) email = pa.email || "";
      if (s.inscrits.some(i => i.nom.toLowerCase() === nom.toLowerCase())) return;
      s.inscrits.push({ id: uid(), nom, email, present: null, note: "", com: "" }); n++;
    });
    return n;
  }
  function icsSession(p, s) {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z"; const h = heureOk(s.heure); const fin = plusMinutes(s.date, h, +s.duree || 60);
    const RL = ressourcesFormation(p).filter(r => r.lien); const desc = [s.notes, RL.length ? "Ressources :\n" + RL.map(r => `${r.titre} : ${urlOk(r.lien)}`).join("\n") : ""].filter(Boolean).join("\n\n");
    const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Cockpit Projet//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", ...VTZ, "BEGIN:VEVENT", `UID:${s.id}@cockpit-projet`, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Europe/Paris:${icsDate(s.date, h)}`, `DTEND;TZID=Europe/Paris:${icsDate(fin.d, fin.h)}`, `SUMMARY:${icsTxt(`[${p.code || p.nom}] Formation : ${s.titre}`)}`, `LOCATION:${icsTxt(s.lieu || "")}`, `DESCRIPTION:${icsTxt(desc)}`,
      ...s.inscrits.filter(i => i.email).map(i => `ATTENDEE;CN=${icsTxt(i.nom)};ROLE=REQ-PARTICIPANT:mailto:${i.email}`), "END:VEVENT", "END:VCALENDAR"];
    telecharger(`formation-${nomFichier(p)}-${s.date || "session"}.ics`, L.map(plier).join("\r\n"), "text/calendar;charset=utf-8"); toast("📅 Session exportée : ouvre le fichier pour l'ajouter à Outlook");
  }
  function convoquer(p, s) {
    const dest = s.inscrits.map(i => i.email).filter(Boolean);
    const corps = [`Bonjour,`, ``, `Vous êtes inscrit(e) à la formation « ${s.titre} » (projet ${p.nom}) :`, `• ${s.date ? fmtLong(s.date) : "date à confirmer"}${s.heure ? ` à ${heureOk(s.heure).replace(":", "h")}` : ""}${s.duree ? ` (${s.duree} min)` : ""}`, s.lieu ? `• Lieu : ${s.lieu}` : "",
      ...(ressourcesFormation(p).some(r => r.lien) ? [``, `Pour aller plus loin :`, ...ressourcesFormation(p).filter(r => r.lien).map(r => `• ${r.titre} : ${urlOk(r.lien)}`)] : []), ``, `Bonne journée,`].filter(x => x !== "").join("\n").replace("Bonjour,\n", "Bonjour,\n\n").replace("\nBonne", "\n\nBonne");
    location.href = `mailto:?bcc=${encodeURIComponent(dest.join(";"))}&subject=${encodeURIComponent(`Formation : ${s.titre}`)}&body=${encodeURIComponent(corps)}`;
    toast(dest.length ? `✉️ Message préparé pour ${dest.length} participant(s), rien n'est envoyé sans toi` : "✉️ Message préparé : ajoute les destinataires");
  }
  function emargement(p, s) {
    imprimerHTML(`Émargement · ${s.titre}`, `<h1>Feuille d'émargement</h1><p><b>${esc(s.titre)}</b> · projet ${esc(p.nom)}</p><p>${s.date ? fmtLong(s.date) : ""}${s.heure ? ` à ${heureOk(s.heure).replace(":", "h")}` : ""}${s.lieu ? ` · ${esc(s.lieu)}` : ""}${s.formateur ? ` · formateur : ${esc(s.formateur)}` : ""}</p>
      <table class="l8-table imp fm-emarg"><tr><th>Nom</th><th>Signature</th><th>Évaluation (1 à 5)</th></tr>${[...s.inscrits, ...Array(3).fill({ nom: "" })].map(i => `<tr><td>${esc(i.nom)}</td><td></td><td></td></tr>`).join("")}</table>`);
  }

  // ─────────────── 🔧 MCO : support, outils du run, backlog du prochain lot
  function mcoDe(p) {
    const M = p.mco = p.mco || {};
    M.liens = Object.assign({ ticketing: "", stats: "", supervision: "", doc: "", backlog: "" }, M.liens || {});
    M.support = Object.assign({ n1: "", n2: "", editeur: "", horaires: "", escalade: "" }, M.support || {});
    M.lot = Object.assign({ nom: "Prochain lot", date: "" }, M.lot || {}); M.backlog = M.backlog || [];
    return M;
  }
  const LIENS_MCO = [["ticketing", "🎫", "Outil de ticketing", "Là où les utilisateurs signalent un problème"], ["stats", "📊", "Statistiques d'utilisation", "Connexions, utilisateurs actifs, usage des fonctions"], ["supervision", "🖥️", "Supervision", "Disponibilité, alertes, performances"], ["doc", "📘", "Documentation d'exploitation", "Procédures, architecture, contacts"], ["backlog", "📦", "Backlog du prochain lot (Jira, ClickUp…)", "Si le backlog vit dans un autre outil"]];
  const SUPPORT_MCO = [["n1", "Support de niveau 1", "Qui répond aux utilisateurs (centre de services, référent…)"], ["n2", "Support de niveau 2 / TMA", "Qui analyse et corrige"], ["editeur", "Support de l'éditeur", "Contact, contrat, numéro de client"], ["horaires", "Horaires et délais", "Ex : jours ouvrés 8h-18h, prise en charge en 4 h"], ["escalade", "Procédure d'escalade", "Qui prévenir quand un incident est bloquant"]];
  const TYPES_BL = { evolution: ["✨", "Évolution"], correctif: ["🐞", "Correctif"], amelioration: ["💡", "Amélioration"], dette: ["🧹", "Dette technique"] };
  const ST_BL = { idee: "💭 À étudier", retenu: "👍 Retenu", planifie: "📅 Planifié dans le lot", livre: "✅ Livré", abandonne: "🚫 Abandonné" };
  const PRIO_MCO = { haute: ["Haute", "danger"], moyenne: ["Moyenne", "warn"], basse: ["Basse", "soft"] };
  const SRC_BL = { utilisateur: "Utilisateurs", support: "Support", anomalie: "Anomalie", retex: "Retex", metier: "Métier", autre: "Autre" };
  function vueMco() {
    const p = proj(); const M = mcoDe(p); const B = M.backlog; const mep = jalonDeMep(p); const hc = mepDe(p).hypercareFin;
    const ordre = Object.keys(ST_BL), op = Object.keys(PRIO_MCO);
    const L = B.slice().sort((a, b) => ordre.indexOf(a.statut) - ordre.indexOf(b.statut) || op.indexOf(a.priorite) - op.indexOf(b.priorite));
    const dansLot = B.filter(x => ["retenu", "planifie"].includes(x.statut)); const charge = dansLot.reduce((n, x) => n + num(x.estimation), 0);
    const anoRep = moduleActif(p, "qualite") ? qualiteDe(p).anos.filter(a => a.statut === "reportee" && !B.some(x => x.sourceId === a.id)) : [];
    const renouv = renouvDe(p);
    return `<div class="toolbar cp-tools"><h2 style="margin:0">🔧 MCO · maintien en conditions opérationnelles</h2><span class="spacer"></span><button class="btn ghost small" data-act="im-ouvrir" data-id="mco">📥 Importer le backlog (Jira, ClickUp)</button><button class="btn ghost small" data-act="mco-csv">📊 CSV</button><button class="btn small" data-act="capture">⛶ Mode capture</button></div>
      <p class="aide-i">La vie de l'application après la mise en production : qui assure le support, où sont les outils du run (ticketing, statistiques, supervision) et ce qui attend dans le backlog du prochain lot.</p>
      ${mep || hc || renouv.length ? `<div class="hl-banner" style="--k:#5a9fc9;margin-bottom:12px"><span>${[mep && `🚀 Mise en production : ${fmtDate(mep.date)}${mep.atteint ? " ✓" : ""}`, hc && `🛟 Fin de l'hypercare : ${fmtDate(hc)}`, renouv.length && `🔁 ${nbTxt(renouv.length, "contrat ou licence suivi", "contrats ou licences suivis")}`].filter(Boolean).join(" · ")}</span>${renouv.length && moduleActif(p, "budget") ? `<span class="spacer"></span><span class="link" data-act="module" data-id="budget">Renouvellements →</span>` : ""}</div>` : ""}
      <div class="two mco-haut"><section class="panel"><h3>🔗 Outils du run</h3>${LIENS_MCO.map(([k, e, l, aide]) => `<div class="mco-lien"><span class="mco-ic">${e}</span><div style="flex:1;min-width:0"><label>${l}</label><input class="inp" data-mcol="${k}" value="${esc(M.liens[k])}" placeholder="${aide}"></div>${M.liens[k] ? `<a class="btn ghost small" href="${esc(urlOk(M.liens[k]))}" target="_blank" rel="noopener">Ouvrir ↗</a>` : ""}</div>`).join("")}</section>
        <section class="panel"><h3>🛟 Organisation du support</h3>${SUPPORT_MCO.map(([k, l, aide]) => `<div class="field"><label>${l}</label>${k === "escalade" ? `<textarea class="inp" rows="2" data-mcos="${k}" placeholder="${aide}">${esc(M.support[k])}</textarea>` : `<input class="inp" data-mcos="${k}" value="${esc(M.support[k])}" placeholder="${aide}">`}</div>`).join("")}</section></div>
      <section class="panel"><div class="row" style="margin-bottom:8px;gap:8px"><h3 style="margin:0">📦 Backlog du</h3><input class="inp mco-lot" data-mcolot="nom" value="${esc(M.lot.nom)}"><span class="muted">prévu le</span><input type="date" class="inp" style="max-width:160px" data-mcolot="date" value="${esc(M.lot.date)}"><span class="spacer"></span>
          ${anoRep.length ? `<button class="btn ghost small cp-tools" data-act="mco-anos">＋ ${nbTxt(anoRep.length, "anomalie reportée", "anomalies reportées")}</button>` : ""}<button class="btn small cp-tools" data-act="mco-item">＋ Élément</button></div>
        <div class="mini-kpis mco-kpis"><div><b>${dansLot.length}</b><span>retenu${pl_(dansLot.length)} pour le lot</span></div><div><b>${charge ? String(Math.round(charge * 10) / 10).replace(".", ",") + " j" : "—"}</b><span>charge estimée</span></div><div><b>${B.filter(x => x.statut === "idee").length}</b><span>à étudier</span></div><div><b>${B.filter(x => x.type === "correctif" && !["livre", "abandonne"].includes(x.statut)).length}</b><span>correctif${pl_(B.filter(x => x.type === "correctif" && !["livre", "abandonne"].includes(x.statut)).length)} en attente</span></div></div>
        ${L.length ? `<div class="l8-scroll"><table class="l8-table"><thead><tr><th>Élément</th><th>Type</th><th>Source</th><th>Priorité</th><th title="jours">Estimation</th><th>Statut</th></tr></thead><tbody>
          ${L.map(x => `<tr class="${["livre", "abandonne"].includes(x.statut) ? "qa-close" : ""}"><td><span class="clic" data-act="mco-item" data-id="${x.id}"><b>${esc(x.titre)}</b></span>${x.demandeur ? `<div class="muted" style="font-size:.78rem">demandé par ${esc(x.demandeur)}</div>` : ""}</td>
            <td>${(TYPES_BL[x.type] || TYPES_BL.evolution).join(" ")}</td><td class="muted">${SRC_BL[x.source] || ""}</td>
            <td><select class="inp" data-mcob="${x.id}" data-k="priorite">${Object.entries(PRIO_MCO).map(([k, [l]]) => `<option value="${k}" ${x.priorite === k ? "selected" : ""}>${l}</option>`).join("")}</select></td>
            <td><input class="inp mep-d" data-mcob="${x.id}" data-k="estimation" value="${esc(x.estimation || "")}" inputmode="decimal" placeholder="j"></td>
            <td><select class="inp" data-mcob="${x.id}" data-k="statut">${Object.entries(ST_BL).map(([k, l]) => `<option value="${k}" ${x.statut === k ? "selected" : ""}>${l}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table></div>`
          : `<p class="muted" style="margin:0">Les demandes d'évolution des utilisateurs, les correctifs reportés, les améliorations notées au RETEX : tout ce qui pourrait entrer dans le prochain lot.</p>`}</section>`;
  }
  function ouvrirItemMco(p, id, init) {
    const M = mcoDe(p); const nouveau = !id;
    const x = nouveau ? { id: uid(), titre: "", type: "evolution", source: "utilisateur", sourceId: "", priorite: "moyenne", estimation: "", statut: "idee", demandeur: "", notes: "", creeLe: today(), ...(init || {}) } : M.backlog.find(y => y.id === id);
    if (!x) return;
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">📦 ${nouveau ? "Nouvel élément" : "Élément du backlog"}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="field"><label>Élément *</label><input type="text" id="mbTit" value="${esc(x.titre)}" placeholder="Ex : export PDF des notes de frais"></div>
        <div class="three"><div class="field"><label>Type</label><select id="mbType">${Object.entries(TYPES_BL).map(([k, [e, l]]) => `<option value="${k}" ${x.type === k ? "selected" : ""}>${e} ${l}</option>`).join("")}</select></div>
          <div class="field"><label>Source</label><select id="mbSrc">${Object.entries(SRC_BL).map(([k, l]) => `<option value="${k}" ${x.source === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
          <div class="field"><label>Demandeur</label><input type="text" id="mbDem" list="dlPersonnes" value="${esc(x.demandeur)}"></div></div>
        <div class="three"><div class="field"><label>Priorité</label><select id="mbPrio">${Object.entries(PRIO_MCO).map(([k, [l]]) => `<option value="${k}" ${x.priorite === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
          <div class="field"><label>Estimation (jours)</label><input type="text" id="mbEst" value="${esc(x.estimation)}" inputmode="decimal"></div>
          <div class="field"><label>Statut</label><select id="mbSt">${Object.entries(ST_BL).map(([k, l]) => `<option value="${k}" ${x.statut === k ? "selected" : ""}>${l}</option>`).join("")}</select></div></div>
        <div class="field"><label>Notes</label><textarea id="mbNotes" rows="3">${esc(x.notes)}</textarea></div>
      </div>
      <div class="modal-foot">${!nouveau ? `<button class="btn danger" id="mbDel">🗑️ Supprimer</button>` : "<span></span>"}<div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="mbOk">Enregistrer</button></div></div>`);
    $("#mbOk").onclick = () => {
      const titre = $("#mbTit").value.trim(); if (!titre) { $("#mbTit").focus(); toast("✋ Décris l'élément"); return; }
      Object.assign(x, { titre, type: $("#mbType").value, source: $("#mbSrc").value, demandeur: $("#mbDem").value.trim(), priorite: $("#mbPrio").value, estimation: $("#mbEst").value.trim(), statut: $("#mbSt").value, notes: $("#mbNotes").value });
      if (nouveau) M.backlog.push(x); save(); closeModal(); toast(nouveau ? "📦 Ajouté au backlog du prochain lot" : "✅ Enregistré");
    };
    $("#mbDel")?.addEventListener("click", () => { if (!confirm(`Supprimer « ${x.titre} » ?`)) return; M.backlog = M.backlog.filter(y => y !== x); save(); closeModal(); toast("🗑️ Supprimé"); });
  }
  const itemDepuisAno = a => ({ id: uid(), titre: a.titre, type: "correctif", source: "anomalie", sourceId: a.id, priorite: a.gravite === "majeure" ? "haute" : "moyenne", estimation: "", statut: "retenu", demandeur: a.par || "", notes: `Anomalie A${a.num} reportée (${GRAV_ANO[a.gravite]?.[0] || ""}).`, creeLe: today() });

  // ─────────────── Évènements
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el) return; const a = el.dataset.act;
    if (!/^(jn|mep|qa|fm|mco)-/.test(a)) return;
    const p = proj(); if (!p) return; const id = el.dataset.id;
    // journal
    if (a === "jn-edit") { ui.jnEdit = ui.jnEdit === id ? null : id; render(); return; }
    if (a === "jn-autre") { ouvrirNoteAutreDate(p); return; }
    if (a === "jn-export") { exporterJournal(p); return; }
    if (a === "jn-heure") { const ta = $(`[data-jn-txt="${id}"]`); if (!ta) return; const v = ta.value; ta.value = v + (v && !v.endsWith("\n") ? "\n" : "") + `${maintenantHM()} · `; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); ta.dispatchEvent(new Event("input", { bubbles: true })); return; }
    // mise en production
    const M = mepDe(p);
    if (a === "mep-st") { const x = M.taches.find(y => y.id === id); if (x) { x.statut = el.dataset.v; if (x.statut === "fait" && !x.faitA) x.faitA = new Date().toISOString(); save(); render(); } return; }
    if (a === "mep-suppr") { const x = M.taches.find(y => y.id === id); if (x && confirm(`Supprimer l'étape « ${x.lib || "sans titre"} » ?`)) { M.taches = M.taches.filter(y => y !== x); save(); render(); } return; }
    if (a === "mep-tache") { const j = jalonDeMep(p); M.taches.push({ id: uid(), date: j?.date || today(), heure: "", duree: "", lib: el.dataset.dec ? "Point de décision : " : "", qui: "", statut: "", com: "", decision: !!el.dataset.dec }); save(); render(); return; }
    if (a === "mep-type") { const j = jalonDeMep(p); if (!j) return; DEROULE_TYPE.forEach(([n, heure, duree, lib, dec]) => M.taches.push({ id: uid(), date: decalOuvres(j.date, n), heure, duree: String(duree), lib, qui: "", statut: "", com: "", decision: !!dec })); save(); render(); toast("✨ 14 étapes ajoutées : adapte-les et affecte un intervenant à chacune"); return; }
    if (a === "mep-interv") { M.intervenants.push({ id: uid(), nom: "", role: "", orga: "", tel: "", email: "", astreinte: false }); save(); render(); return; }
    if (a === "mep-interv-suppr") { M.intervenants = M.intervenants.filter(y => y.id !== id); save(); render(); return; }
    if (a === "mep-equipe") { let n = 0; p.interlocuteurs.forEach(i => { const pe = personne(i.personneId); if (!pe || M.intervenants.some(x => x.nom === pe.nom)) return; M.intervenants.push({ id: uid(), nom: pe.nom, role: i.role || "", orga: pe.entite || "", tel: pe.tel || "", email: pe.email || "", astreinte: false }); n++; }); save(); render(); toast(n ? `👥 ${nbTxt(n, "intervenant ajouté", "intervenants ajoutés")} : retire ceux qui ne participent pas` : "Toute l'équipe projet est déjà dans la liste"); return; }
    if (a === "mep-imprimer") { imprimerHTML(`Plan de mise en production · ${p.nom}`, htmlImpressionMep(p)); return; }
    if (a === "mep-csv") { csvDl(p, "mise-en-production", ["Date", "Heure", "Durée (min)", "Étape", "Point de décision", "Qui", "Statut", "Commentaire"], tachesMep(M).map(x => [x.date, x.heure, x.duree, x.lib, x.decision ? "oui" : "", nomInterv(M, x.qui), STATUTS_MEP[x.statut || ""][1], x.com || ""])); return; }
    // tests & anomalies
    const Q = qualiteDe(p);
    if (a === "qa-vue") { ui.vueQa = id; render(); window.scrollTo(0, 0); return; }
    if (a === "qa-mode") { Q[el.dataset.k].mode = el.dataset.v; save(); render(); return; }
    if (a === "qa-camp") { ui.qaCamp = id || ""; render(); return; }
    if (a === "qa-camp-edit") { ouvrirCampagne(p, id); return; }
    if (a === "qa-cas") { ouvrirCas(p, id); return; }
    if (a === "qa-coller") { collerCas(p); return; }
    if (a === "qa-st") { const c = Q.cas.find(y => y.id === id); if (c) { c.statut = el.dataset.v; c.joueLe = c.statut ? today() : ""; save(); render(); if (c.statut === "ko" && !c.anoId) toast("❌ Cas KO : « ＋ Anomalie » pour la déclarer"); } return; }
    if (a === "qa-ano") { ouvrirAnomalie(p, id); return; }
    if (a === "qa-ano-depuis") { ouvrirAnomalie(p, null, id); return; }
    if (a === "qa-filtre") { ui.qaFiltre = id; render(); return; }
    if (a === "qa-grav") { ui.qaGrav = id || ""; render(); return; }
    if (a === "qa-ano-lot") { const x = Q.anos.find(y => y.id === id); if (!x) return; x.statut = "reportee"; mcoDe(p).backlog.push(itemDepuisAno(x)); save(); render(); toast(`📦 A${x.num} reportée au backlog du prochain lot (onglet MCO)`); return; }
    if (a === "qa-csv-cas") { csvDl(p, "cas-de-test", ["Réf.", "Cas de test", "Fonction", "Campagne", "Testeur", "Résultat", "Joué le", "Anomalie", "Commentaire"], Q.cas.map(c => [c.ref, c.titre, c.fonction, Q.campagnes.find(x => x.id === c.campagneId)?.nom || "", c.testeur, ST_CAS[c.statut || ""][1], c.joueLe, Q.anos.find(x => x.id === c.anoId) ? "A" + Q.anos.find(x => x.id === c.anoId).num : "", c.commentaire])); return; }
    if (a === "qa-csv-ano") { csvDl(p, "anomalies", ["N°", "Anomalie", "Gravité", "Statut", "Environnement", "Détectée le", "Par", "Assignée à", "Corrigée le", "Lien", "Description"], Q.anos.map(x => ["A" + x.num, x.titre, GRAV_ANO[x.gravite]?.[0], ST_ANO[x.statut], x.env, x.detecteeLe, x.par, x.assigne, x.corrigeeLe, x.lien, x.description])); return; }
    // formation
    const F = formationDe(p); const sess = sid => F.sessions.find(y => y.id === sid);
    if (a === "fm-ouvrir-tuile") { ui.fmSel = id; allerA("projet", "formation"); render(); window.scrollTo(0, 0); return; }
    if (a === "fm-ouvrir") { ui.fmSel = ui.fmSel === id ? null : id; render(); return; }
    if (a === "fm-session") { ouvrirSession(p, id); return; }
    if (a === "fm-res") { ouvrirRessource(p, id || "autre"); return; }
    if (a === "fm-liv") { ouvrirLivrable(id); return; }
    if (a === "fm-res-suppr") { F.ressources = F.ressources.filter(y => y.id !== id); save(); render(); return; }
    if (a === "fm-copier") { const t = ressourcesFormation(p).filter(r => r.lien).map(r => `${r.titre} : ${urlOk(r.lien)}`).join("\n"); navigator.clipboard?.writeText(t).then(() => toast("📋 Liens copiés : colle-les dans ton message"), () => toast("Copie impossible")); return; }
    if (a === "fm-inscrire") { const s = sess(id); const ta = $(`[data-fm-ajout="${id}"]`); if (!s || !ta?.value.trim()) { toast("✋ Écris un nom (ou colle une liste)"); return; } const n = inscrire(p, s, ta.value); save(); render(); toast(n ? `🧑‍🎓 ${nbTxt(n, "inscrit ajouté", "inscrits ajoutés")}` : "Déjà inscrit(s)"); return; }
    if (a === "fm-pres") { const s = sess(el.dataset.s); const i = s?.inscrits.find(y => y.id === id); if (i) { const v = el.dataset.v === "1"; i.present = i.present === v ? null : v; save(); render(); } return; }
    if (a === "fm-desinscrire") { const s = sess(el.dataset.s); if (s) { s.inscrits = s.inscrits.filter(y => y.id !== id); save(); render(); } return; }
    if (a === "fm-ics") { const s = sess(id); if (s?.date) icsSession(p, s); else toast("✋ Indique d'abord la date de la session"); return; }
    if (a === "fm-convoc") { const s = sess(id); if (s) convoquer(p, s); return; }
    if (a === "fm-emarg") { const s = sess(id); if (s) emargement(p, s); return; }
    if (a === "fm-csv") { csvDl(p, "formation", ["Session", "Date", "Heure", "Lieu", "Formateur", "Participant", "E-mail", "Présent", "Évaluation (1-5)", "Commentaire"], F.sessions.flatMap(s => (s.inscrits.length ? s.inscrits : [{}]).map(i => [s.titre, s.date, s.heure, s.lieu, s.formateur, i.nom || "", i.email || "", i.present == null ? "" : i.present ? "oui" : "non", i.note || "", i.com || ""]))); return; }
    // MCO
    const MC = mcoDe(p);
    if (a === "mco-item") { ouvrirItemMco(p, id); return; }
    if (a === "mco-anos") { const L = qualiteDe(p).anos.filter(x => x.statut === "reportee" && !MC.backlog.some(y => y.sourceId === x.id)); L.forEach(x => MC.backlog.push(itemDepuisAno(x))); save(); render(); toast(`📦 ${nbTxt(L.length, "anomalie ajoutée", "anomalies ajoutées")} au backlog`); return; }
    if (a === "mco-csv") { csvDl(p, "backlog-prochain-lot", ["Élément", "Type", "Source", "Demandeur", "Priorité", "Estimation (j)", "Statut", "Notes"], MC.backlog.map(x => [x.titre, (TYPES_BL[x.type] || TYPES_BL.evolution)[1], SRC_BL[x.source] || "", x.demandeur, PRIO_MCO[x.priorite]?.[0], x.estimation, ST_BL[x.statut], x.notes])); return; }
  });
  document.addEventListener("input", e => {
    const d = e.target.dataset || {}; if (!(d.jnTxt || d.jnQ !== undefined || d.qar)) return;
    const p = proj(); if (!p) return;
    if (d.jnTxt) { const x = journalDe(p).find(y => y.id === d.jnTxt); if (x) { x.texte = e.target.value; x.majLe = new Date().toISOString(); save(); } return; }
    if (d.jnQ !== undefined) { ui.jnQ = e.target.value; const pos = e.target.selectionStart; render(); const q = $("[data-jn-q]"); if (q) { q.focus(); q.setSelectionRange(pos, pos); } return; }
    if (d.qar) { const R = qualiteDe(p).tests.resume; R[d.qar] = e.target.value; R.majLe = today(); save(); return; }
  });
  document.addEventListener("change", e => {
    const d = e.target.dataset || {}; const p = proj(); if (!p) return;
    const v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    if (d.mept) { const x = mepDe(p).taches.find(y => y.id === d.mept); if (x) { x[d.k] = v; save(); if (["date", "heure", "qui"].includes(d.k)) render(); } }
    else if (d.mepi) { const x = mepDe(p).intervenants.find(y => y.id === d.mepi); if (x) { x[d.k] = v; if (d.k === "nom" && !x.email) { const pe = S.annuaire.find(y => y.nom === v); if (pe) { x.email = pe.email || ""; x.tel = x.tel || pe.tel || ""; x.orga = x.orga || pe.entite || ""; } } save(); render(); } }
    else if (d.mepf) { mepDe(p)[d.mepf] = v; save(); if (d.mepf === "jalonId") render(); }
    else if (d.qaf) { qualiteDe(p)[d.qaf][d.k] = v.trim(); save(); render(); }
    else if (d.qaAnoSt) { const x = qualiteDe(p).anos.find(y => y.id === d.qaAnoSt); if (x) { x.statut = v; if (["corrigee", "fermee"].includes(v) && !x.corrigeeLe) x.corrigeeLe = today(); save(); render(); } }
    else if (d.fmNote || d.fmCom) { const s = formationDe(p).sessions.find(y => y.id === (d.fmNote || d.fmCom)); const i = s?.inscrits.find(y => y.id === d.id); if (i) { if (d.fmNote) i.note = v; else i.com = v; save(); if (d.fmNote) render(); } }
    else if (d.mcol) { mcoDe(p).liens[d.mcol] = v.trim(); save(); render(); }
    else if (d.mcos) { mcoDe(p).support[d.mcos] = v; save(); }
    else if (d.mcolot) { mcoDe(p).lot[d.mcolot] = v; save(); }
    else if (d.mcob) { const x = mcoDe(p).backlog.find(y => y.id === d.mcob); if (x) { x[d.k] = v; save(); render(); } }
  });

  // ─────────────── Branchements : étapes, coach, bilan de santé
  [["recette", [PG("🧪", "Tests", "qualite", "tests"), PG("🐞", "Anomalies", "qualite", "anomalies")]],
   ["recettemep", [PG("🧪", "Tests & anomalies", "qualite", "tests"), PG("🚀", "Plan de mise en production", "planif", "mep"), PG("🧑‍🏫", "Formation", "formation")]],
   ["deploiement", [PG("🚀", "Plan de mise en production", "planif", "mep"), PG("🧑‍🏫", "Formation", "formation"), PG("🐞", "Anomalies", "qualite", "anomalies"), PG("🔧", "MCO", "mco")]],
   ["accompagnement", [PG("🧑‍🏫", "Formation", "formation"), PG("🐞", "Anomalies", "qualite", "anomalies"), PG("🔧", "MCO", "mco")]],
   ["cloture", [PG("🔧", "MCO (transfert, prochain lot)", "mco")]],
   ["realisation", [PG("📓", "Journal de bord", "cockpit", "journal")]]].forEach(([id, L]) => { if (ETAPE[id]) ETAPE[id].pages.push(...L); });
  (() => {
    const pas = (etape, cle) => COACH[etape]?.pas.find(x => x[0] === cle);
    let x = pas("deploiement", "planmep"); if (x) { const f = x[2]; x[2] = p => mepDe(p).taches.length >= 3 || (f ? f(p) : false); x[3] = ["page", "planif", "mep"]; }
    x = pas("deploiement", "formation"); if (x) { x[2] = p => formationDe(p).sessions.some(s => s.date && s.date <= today() && s.inscrits?.some(i => i.present)); x[3] = ["page", "formation", ""]; }
    if (COACH.recette) COACH.recette.pas.splice(1, 0, ["tests", "Suivre les tests et les anomalies de recette", p => qualiteDe(p).cas.some(c => c.statut) || !!qualiteDe(p).tests.lien || qualiteDe(p).anos.length > 0, ["page", "qualite", "tests"]]);
    x = pas("accompagnement", "renfort"); if (x) { x[2] = p => !!(mcoDe(p).support.n1 || mcoDe(p).liens.ticketing); x[3] = ["page", "mco", ""]; }
    x = pas("accompagnement", "anomalies"); if (x) { x[2] = p => anosAuto(p) ? !qualiteDe(p).anos.some(a => anoOuverte(a) && a.gravite !== "mineure") : null; x[3] = ["page", "qualite", "anomalies"]; }
    x = pas("accompagnement", "adoption"); if (x) { x[3] = ["page", "mco", ""]; }
    x = pas("cloture", "transfert"); if (x) { x[2] = p => !!((mcoDe(p).support.n1 || mcoDe(p).support.n2) && mcoDe(p).liens.ticketing); x[3] = ["page", "mco", ""]; }
    if (COACH.cloture && !pas("cloture", "lot")) COACH.cloture.pas.push(["lot", "Préparer le backlog du prochain lot (évolutions, correctifs reportés)", p => mcoDe(p).backlog.length > 0, ["page", "mco", ""]]);
  })();
  Object.assign(THEMES_SANTE, { qualite: "🧪 Tests et anomalies", formation: "🧑‍🏫 Formation", mco: "🔧 MCO" });
  Object.assign(THEME_MODULE, { qualite: "qualite", formation: "formation", mco: "mco" });
  ["mepPlan", "anoBloquante", "mcoPret"].forEach(k => SANTE_ESSENTIELS.add(k));
  CONTROLES_SANTE.push(
    { id: "mepPlan", theme: "planning", niv: "o", lib: "Le plan de mise en production est prêt avant la bascule", go: ["planif", "mep"], corriger: "Préparer le plan",
      si: (p, c) => { const j = p.planning?.methode && jalonDeMep(p); return !!j && !j.atteint && diffJ(c.t, j.date) >= 0 && diffJ(c.t, j.date) <= 15; },
      pourquoi: "Une bascule sans déroulé écrit, sans intervenants identifiés ni point de non-retour, c'est l'improvisation le jour où tout le monde est sous pression.",
      f: (p, c) => { const M = mepDe(p); const j = jalonDeMep(p); const L = [M.taches.length < 3 && "le déroulé heure par heure", !M.intervenants.length && "les intervenants", !M.retour.trim() && "le retour arrière"].filter(Boolean);
        return L.length ? { constat: `Mise en production dans ${diffJ(c.t, j.date)} j : il manque ${L.join(", ")}` } : null; } },
    { id: "anoBloquante", theme: "qualite", niv: "o", lib: "Aucune anomalie bloquante ouverte à l'approche de la mise en production", go: ["qualite", "anomalies"], corriger: "Voir les anomalies",
      si: p => anosAuto(p), pourquoi: "Une anomalie bloquante ouverte, c'est un No-Go annoncé : elle doit être corrigée ou requalifiée avant la décision.",
      f: (p, c) => { const L = qualiteDe(p).anos.filter(a => anoOuverte(a) && a.gravite === "bloquante"); if (!L.length) return null; const j = p.planning?.methode ? jalonDeMep(p) : null; const n = j && !j.atteint ? diffJ(c.t, j.date) : null; const proche = n != null && n <= 10;
        return { niv: proche ? "r" : "o", constat: `${nbTxt(L.length, "anomalie bloquante ouverte", "anomalies bloquantes ouvertes")}${n == null || n > 10 ? "" : n >= 0 ? ` à ${n} j de la mise en production` : `, mise en production prévue le ${fmtDate(j.date)}`}`, items: L.map(a => ({ lib: `A${a.num} · ${a.titre}`, k: "page", m: "qualite", s: "anomalies" })) }; } },
    { id: "formationPresence", theme: "formation", niv: "b", lib: "Les présences et les évaluations des formations passées sont saisies", go: ["formation"], corriger: "Saisir les présences",
      si: p => formationDe(p).sessions.length > 0, pourquoi: "Savoir qui a été formé (et qui ne l'a pas été) permet de relancer les absents avant qu'ils n'appellent le support.",
      f: p => { const L = formationDe(p).sessions.filter(presencesASaisir); return L.length ? { constat: `${nbTxt(L.length, "session passée", "sessions passées")} sans présences saisies`, items: L.map(s => ({ lib: `${s.titre} · ${fmtDate(s.date)}`, k: "page", m: "formation", s: "" })) } : null; } },
    { id: "mcoPret", theme: "mco", niv: "o", lib: "Le support est organisé pour l'après mise en production", go: ["mco"], corriger: "Organiser le MCO",
      si: (p, c) => { const j = p.planning?.methode && jalonDeMep(p); return !!j && (j.atteint || diffJ(c.t, j.date) <= 15); },
      pourquoi: "Dès l'ouverture, les utilisateurs doivent savoir à qui s'adresser, et le support doit savoir quoi faire d'un incident bloquant.",
      f: p => { const M = mcoDe(p); const L = [!(M.support.n1 || M.support.n2) && "qui assure le support", !M.liens.ticketing && "l'outil de ticketing"].filter(Boolean); return L.length ? { constat: `Après la mise en production : il manque ${L.join(" et ")}` } : null; } },
  );

  // ─────────────── « À faire aujourd'hui » : étapes de bascule et formations du jour, présences à saisir
  function aFaireLot8(p) {
    const t = today(); const out = { mep: [], form: [], pres: [] };
    if (p.mep?.taches?.length) out.mep = tachesMep(mepDe(p)).filter(x => x.date === t && x.statut !== "fait");
    if (p.formation?.sessions?.length && moduleActif(p, "formation")) {
      out.form = p.formation.sessions.filter(s => s.date === t);
      out.pres = p.formation.sessions.filter(s => presencesASaisir(s) && s.date >= addJ(t, -30));
    }
    return out;
  }

  // ─────────────── 📥 Imports : cas de test et résultats (Squash, Excel), anomalies et backlog MCO (Jira, ClickUp)
  // Lecture d'un classeur .xlsx (zip de fichiers XML) : une liste de feuilles { nom, rows }
  async function lireXlsx(buf) {
    const F = await lireZip(buf); const dec = new TextDecoder(); const dp = new DOMParser();
    const xml = n => { const f = F.find(x => x.nom === n); return f ? dp.parseFromString(dec.decode(f.data), "application/xml") : null; };
    const tags = (d, t) => d ? [...d.getElementsByTagName(t)] : [];
    const ss = tags(xml("xl/sharedStrings.xml"), "si").map(si => tags(si, "t").map(t => t.textContent).join(""));
    const rels = {}; tags(xml("xl/_rels/workbook.xml.rels"), "Relationship").forEach(r => { rels[r.getAttribute("Id")] = "xl/" + r.getAttribute("Target").replace(/^\/?xl\//, ""); });
    let feuilles = tags(xml("xl/workbook.xml"), "sheet").map(s => ({ nom: s.getAttribute("name"), fichier: rels[s.getAttribute("r:id")] || "" })).filter(s => s.fichier);
    if (!feuilles.length) feuilles = F.filter(f => /^xl\/worksheets\/sheet\d+\.xml$/.test(f.nom)).map((f, i) => ({ nom: "Feuille " + (i + 1), fichier: f.nom }));
    const col = ref => [...ref.replace(/\d+/g, "")].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
    return feuilles.map(s => {
      const rows = tags(xml(s.fichier), "row").map(r => { const L = []; tags(r, "c").forEach((c, k) => {
        const t = c.getAttribute("t"); const v = tags(c, "v")[0]?.textContent ?? "";
        L[c.getAttribute("r") ? col(c.getAttribute("r")) : k] = t === "s" ? (ss[+v] ?? "") : t === "inlineStr" ? tags(c, "t").map(e => e.textContent).join("") : v; });
        return Array.from(L, x => x ?? ""); });
      return { nom: s.nom, rows: rows.filter(r => r.some(x => String(x).trim())) };
    }).filter(s => s.rows.length);
  }
  // Date venant d'Excel (numéro de série) ou d'un export texte
  const dateImport = (v, fmt) => /^\d{5}(\.\d+)?$/.test(String(v).trim()) ? new Date(Date.UTC(1899, 11, 30) + Math.round(+v * 86400000)).toISOString().slice(0, 10) : parseDateBl(v, fmt);
  // Lit un fichier choisi : CSV / texte, ou classeur .xlsx (feuilles)
  function lireFichierImport(f, suite) {
    const ext = (f.name.split(".").pop() || "").toLowerCase();
    if (ext === "xls") { toast("✋ Ancien format Excel (.xls) : ouvre-le et enregistre-le en .xlsx ou en .csv"); return; }
    const rd = new FileReader();
    if (ext === "xlsx" || ext === "xlsm") { rd.onload = async () => { try { const S_ = await lireXlsx(rd.result); if (!S_.length) { toast("✋ Le classeur est vide"); return; } suite(S_); } catch (e) { console.warn(e); toast("✋ Classeur illisible : enregistre-le en .csv"); } }; rd.readAsArrayBuffer(f); }
    else { rd.onload = () => suite([{ nom: f.name, rows: parseCSV(rd.result) }]); rd.readAsText(f); }
  }
  function devinerChamps(entetes, champs) {
    const H = entetes.map(normTxt); const M = {};
    champs.forEach(([k, , motifs]) => { let i = -1;
      for (const m of motifs) { i = H.findIndex(h => h === m); if (i >= 0) break; }
      if (i < 0) for (const m of motifs) { i = H.findIndex(h => h.includes(m)); if (i >= 0) break; }
      M[k] = i >= 0 ? entetes[i] : ""; });
    return M;
  }

  // Les trois imports partagent la même fenêtre : 1) fichier ou texte collé, 2) correspondance des colonnes et des valeurs, aperçu, import
  const CIBLES_IMPORT = {
    tests: { titre: "Importer des cas de test et des résultats", couleur: "#2f7d5b", source: "Squash TM, Xray, Excel…",
      aide: "<b>Squash TM</b> : exportez les cas de test (Espace Cas de test › Exporter, format .xlsx) ou les résultats d'une campagne (Espace Campagnes › Exporter, « complet »). <b>Excel</b> : une ligne par cas de test, ou par pas de test (les pas sont regroupés). Un cas déjà présent (même référence, sinon même titre) est mis à jour : son résultat et sa date sont remplacés.",
      champs: [["ref", "Référence", ["tc_reference", "reference", "ref", "reference du cas", "tc_id", "id", "identifiant", "cle", "key"]],
        ["titre", "Cas de test", ["tc_name", "nom du cas de test", "cas de test", "test case", "nom", "name", "titre", "title", "summary", "intitule"]],
        ["fonction", "Fonction / dossier", ["tc_path", "chemin", "path", "dossier", "folder", "fonction", "fonctionnalite", "exigence", "requirement", "module", "composant"]],
        ["campagne", "Campagne / itération", ["cpg_name", "campagne", "campaign", "iteration", "it_name", "test plan", "plan de test", "suite"]],
        ["testeur", "Testeur", ["exec_user", "execute par", "executed by", "testeur", "tester", "assigned to", "assigne", "utilisateur"]],
        ["statut", "Résultat", ["exec_status", "statut d'execution", "execution status", "resultat", "result", "test status", "verdict", "statut", "status"]],
        ["date", "Date d'exécution", ["exec_date", "date d'execution", "execution date", "date de derniere execution", "last execution", "executed on", "date"]],
        ["etapes", "Étapes / action", ["tc_step_action", "action", "etapes", "steps", "step", "pas de test"]],
        ["attendu", "Résultat attendu", ["tc_step_expected_result", "resultat attendu", "expected result", "expected", "attendu"]]],
      cle: "titre", valeurs: "statut", cibles: { "": "⚪ Non joué", ok: "✅ OK", ko: "❌ KO", bloque: "⛔ Bloqué" },
      deviner: s => { const x = normTxt(s); return /(success|succes|passed|^pass|^ok|reussi|conforme|valide)/.test(x) && !/non conforme/.test(x) ? "ok" : /(fail|echec|^ko|non conforme|defect|error|erreur)/.test(x) ? "ko" : /(block|bloqu|untestable|non testable)/.test(x) ? "bloque" : ""; } },
    anos: { titre: "Importer les anomalies", couleur: "#c9605a", source: "Jira, ClickUp…",
      aide: "Exportez le backlog en CSV (Jira : Filtres › Exporter › CSV tous les champs ; ClickUp : ⋯ › Export › CSV), ou repartez du dernier import de l'<b>Analyse du backlog</b>. Seuls les types cochés sont importés. Une anomalie déjà importée (même identifiant) est mise à jour.",
      champs: CHAMPS_BL.filter(([k]) => ["k", "t", "type", "st", "prio", "qui", "cree", "resolu"].includes(k)),
      cle: "t", valeurs: "st", cibles: Object.fromEntries(Object.entries(ST_ANO)),
      deviner: s => ({ afaire: "nouvelle", encours: "encours", bloque: "encours", fait: "fermee" })[catStatut(s)],
      typeOk: t => /bug|anomal|d[ée]faut|defect|incident|probl/i.test(t || "") },
    mco: { titre: "Importer le backlog du prochain lot", couleur: "var(--primary)", source: "Jira, ClickUp…",
      aide: "Exportez le backlog en CSV (Jira : Filtres › Exporter › CSV tous les champs ; ClickUp : ⋯ › Export › CSV), ou repartez du dernier import de l'<b>Analyse du backlog</b>. Seuls les types cochés sont importés. Un élément déjà importé (même identifiant) est mis à jour.",
      champs: CHAMPS_BL.filter(([k]) => ["k", "t", "type", "st", "prio", "qui", "pts"].includes(k)),
      cle: "t", valeurs: "st", cibles: ST_BL,
      deviner: s => ({ afaire: "idee", encours: "planifie", bloque: "retenu", fait: "livre" })[catStatut(s)],
      typeOk: t => !/bug|anomal|d[ée]faut|defect|incident/i.test(t || "") },
  };
  const gravDe = prio => { const x = normTxt(prio); return /(block|bloqu|highest|critique|critical|urgent|p0|bloquant)/.test(x) ? "bloquante" : /(high|haut|major|majeur|elev|p1)/.test(x) ? "majeure" : "mineure"; };
  const prioDe = prio => { const x = normTxt(prio); return /(block|highest|critique|critical|urgent|high|haut|elev|major|p0|p1)/.test(x) ? "haute" : /(low|bas|minor|mineur|p3|p4)/.test(x) ? "basse" : "moyenne"; };
  const typeMcoDe = t => { const x = normTxt(t); return /(bug|anomal|defaut|defect|incident)/.test(x) ? "correctif" : /(dette|debt|tech|refacto)/.test(x) ? "dette" : /(amelio|improv|task|tache)/.test(x) ? "amelioration" : "evolution"; };

  function ouvrirImport(p, cible) {
    const C = CIBLES_IMPORT[cible]; const memo = cible === "tests" ? qualiteDe(p) : cible === "anos" ? qualiteDe(p).anomalies : mcoDe(p);
    const st = { feuilles: null, f: 0, nom: "", M: null, items: null, types: null };
    const bl = cible !== "tests" ? dernierImport(p) : null;
    const tete = sous => `<div class="modal-head" style="--c:${C.couleur}"><div class="row"><h2 style="margin:0">📥 ${C.titre}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div>${sous ? `<div class="muted" style="font-size:.85rem;margin-top:4px">${sous}</div>` : ""}</div>`;
    const etape1 = () => {
      openModal(`${tete(`Depuis ${C.source}`)}
        <div class="modal-body"><div class="aide-box">${C.aide}</div>
          ${bl?.items?.length ? `<button class="btn ghost" id="imBl" style="width:100%;justify-content:flex-start">📈 Reprendre le dernier import de l'Analyse du backlog <span class="muted">· ${fmtDate(bl.date)} · ${nbTxt(bl.items.length, "élément", "éléments")}</span></button>` : ""}
          <div class="field"><label>Fichier (.xlsx ou .csv)</label><input type="file" id="imFile" accept=".csv,.xlsx,.xlsm,.xls,.txt,text/csv"></div>
          <div class="field"><label>… ou collez les lignes (copiées depuis Excel, avec la ligne d'en-têtes)</label><textarea id="imTxt" rows="4"></textarea></div></div>
        <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="imSuite">Suivant →</button></div></div>`);
      $("#imFile").onchange = e => { const f = e.target.files[0]; if (!f) return; st.nom = f.name; lireFichierImport(f, F => { st.feuilles = F; st.f = 0; preparer(); }); };
      $("#imSuite").onclick = () => { const t = $("#imTxt").value.trim(); if (!t) { toast("✋ Choisissez un fichier ou collez les lignes"); return; } st.nom = "texte collé"; st.feuilles = [{ nom: "", rows: parseCSV(t) }]; st.f = 0; preparer(); };
      $("#imBl")?.addEventListener("click", () => { st.nom = `import du backlog du ${fmtDate(bl.date)}`; st.items = bl.items.map(x => ({ ...x })); st.feuilles = null; st.M = { champs: {}, valeurs: { ...(memo.importMap?.valeurs || {}) }, dateFmt: "jm" }; etape2(); });
    };
    const preparer = () => {
      const rows = st.feuilles[st.f].rows; if (rows.length < 2) { toast("✋ Pas de lignes à importer (il faut une ligne d'en-têtes)"); return; }
      const prec = memo.importMap; const auto = devinerChamps(rows[0], C.champs);
      st.M = { champs: {}, valeurs: { ...(prec?.valeurs || {}) }, dateFmt: prec?.dateFmt || "jm" };
      C.champs.forEach(([k]) => { st.M.champs[k] = prec?.champs?.[k] && rows[0].includes(prec.champs[k]) ? prec.champs[k] : auto[k]; });
      st.items = null; etape2();
    };
    // lignes → éléments normalisés
    const lignes = () => {
      if (st.items) return st.items;
      const [H, ...L] = st.feuilles[st.f].rows;
      return L.map(r => { const o = {}; C.champs.forEach(([k]) => { o[k] = valeurCol(H, r, st.M.champs[k]); }); return o; }).filter(o => o[C.cle] || o.ref || o.k);
    };
    const elements = () => {
      let L = lignes();
      if (cible === "tests") { // une ligne par pas de test → regroupées par cas
        const G = new Map();
        L.forEach(o => { const k = o.ref || o.titre; if (!k) return; const g = G.get(k);
          if (!g) G.set(k, { ...o, etapes: o.etapes ? [o.etapes] : [], attendu: o.attendu ? [o.attendu] : [] });
          else { if (o.etapes) g.etapes.push(o.etapes); if (o.attendu) g.attendu.push(o.attendu); ["titre", "fonction", "campagne", "testeur", "statut", "date"].forEach(f => { if (!g[f] && o[f]) g[f] = o[f]; }); } });
        L = [...G.values()].map(g => ({ ...g, etapes: g.etapes.map((x, i) => g.etapes.length > 1 ? `${i + 1}. ${x}` : x).join("\n"), attendu: g.attendu.map((x, i) => g.attendu.length > 1 ? `${i + 1}. ${x}` : x).join("\n") }));
      } else {
        if (!st.types) { const T = [...new Set(L.map(o => o.type || ""))]; st.types = Object.fromEntries(T.map(t => [t, C.typeOk(t) || (T.length === 1)])); }
        L = L.filter(o => st.types[o.type || ""]);
      }
      return L;
    };
    const etape2 = () => {
      const brutes = lignes(); const E = elements();
      const vals = [...new Set(E.map(o => o[C.valeurs]).filter(Boolean))].sort();
      vals.forEach(v => { if (st.M.valeurs[v] == null) st.M.valeurs[v] = C.deviner(v); });
      const H = st.feuilles ? [...new Set(st.feuilles[st.f].rows[0])] : [];
      const opts = sel => `<option value="">—</option>${H.map(h => `<option ${h === sel ? "selected" : ""}>${esc(h)}</option>`).join("")}`;
      const ex = calculer(E, true);
      openModal(`${tete(`${nbTxt(brutes.length, "ligne lue", "lignes lues")} dans ${esc(st.nom)}`)}
        <div class="modal-body">
          ${st.feuilles && st.feuilles.length > 1 ? `<div class="field"><label>Feuille du classeur</label><select class="inp" id="imFeuille">${st.feuilles.map((f, i) => `<option value="${i}" ${i === st.f ? "selected" : ""}>${esc(f.nom)} (${f.rows.length - 1} lignes)</option>`).join("")}</select></div>` : ""}
          ${st.feuilles ? `<div class="field"><label>Colonnes reconnues (corrigez si besoin)</label><div class="bl-map">${C.champs.map(([k, lib]) => `<label><span>${lib}</span><select class="inp" data-imc="${k}">${opts(st.M.champs[k])}</select></label>`).join("")}</div></div>` : ""}
          ${st.types ? `<div class="field"><label>Types à importer</label><div class="row" style="gap:6px;flex-wrap:wrap">${Object.keys(st.types).map(t => `<label class="chip ${st.types[t] ? "on" : ""}" style="cursor:pointer"><input type="checkbox" data-imt="${esc(t)}" ${st.types[t] ? "checked" : ""} hidden>${esc(t || "(sans type)")} <span class="muted">(${lignes().filter(o => (o.type || "") === t).length})</span></label>`).join("")}</div></div>` : ""}
          ${vals.length ? `<div class="field"><label>${cible === "tests" ? "Résultats" : "Statuts"} : correspondance</label><div class="bl-stats">${vals.map(v => `<label><span>${esc(v)} <span class="muted">(${E.filter(o => o[C.valeurs] === v).length})</span></span><select class="inp" data-imv="${esc(v)}">${Object.entries(C.cibles).map(([k, l]) => `<option value="${k}" ${st.M.valeurs[v] === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>`).join("")}</div></div>` : ""}
          <div class="hl-banner" style="--k:${C.couleur}"><span>${ex.nouveaux ? `<b>${ex.nouveaux}</b> nouveau${ex.nouveaux > 1 ? "x" : ""}` : "aucun nouveau"} · ${ex.maj ? `<b>${ex.maj}</b> mis à jour` : "aucun mis à jour"}${cible === "tests" && ex.joues ? ` · ${ex.joues} résultat${pl_(ex.joues)}` : ""}</span></div>
          <div class="field"><label>Aperçu</label><div class="bl-apercu"><table><tbody>${E.slice(0, 5).map(o => `<tr>${(cible === "tests" ? [o.ref, o.titre, o.campagne, o.statut] : [o.k, o.t, o.type, o.st, o.prio]).map(v => `<td>${esc(tronque(v || "", 60))}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>
        </div>
        <div class="modal-foot"><button class="btn ghost" id="imRetour">← Autre fichier</button><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="imOk" ${E.length ? "" : "disabled"}>Importer ${E.length}</button></div></div>`);
      $("#imFeuille")?.addEventListener("change", e => { st.f = +e.target.value; st.types = null; preparer(); });
      $$("#modal [data-imc]").forEach(s => s.onchange = () => { st.M.champs[s.dataset.imc] = s.value; st.types = null; etape2(); });
      $$("#modal [data-imt]").forEach(s => s.onchange = () => { st.types[s.dataset.imt] = s.checked; etape2(); });
      $$("#modal [data-imv]").forEach(s => s.onchange = () => { st.M.valeurs[s.dataset.imv] = s.value; etape2(); });
      $("#imRetour").onclick = etape1;
      $("#imOk").onclick = () => { const r = calculer(elements(), false); memo.importMap = st.M; save(); closeModal(); render();
        toast(`📥 ${r.nouveaux} ajouté${r.nouveaux > 1 ? "s" : ""}, ${r.maj} mis à jour`); };
    };
    // simulation (aperçu) ou import réel
    const calculer = (E, simu) => {
      const r = { nouveaux: 0, maj: 0, joues: 0 }; const val = v => st.M.valeurs[v] ?? C.deviner(v);
      if (cible === "tests") {
        const Q = qualiteDe(p);
        E.forEach(o => {
          let c = (o.ref && Q.cas.find(x => x.ref && normTxt(x.ref) === normTxt(o.ref))) || (!o.ref && o.titre && Q.cas.find(x => normTxt(x.titre) === normTxt(o.titre)));
          const statut = o.statut ? val(o.statut) : null; if (statut) r.joues++;
          if (c) r.maj++; else r.nouveaux++;
          if (simu) return;
          let camp = "";
          if (o.campagne) { let k = Q.campagnes.find(x => normTxt(x.nom) === normTxt(o.campagne)); if (!k) { k = { id: uid(), nom: o.campagne, debut: "", fin: "" }; Q.campagnes.push(k); } camp = k.id; }
          if (!c) { c = { id: uid(), ref: o.ref || "", titre: o.titre || o.ref, fonction: "", campagneId: "", testeur: "", etapes: "", attendu: "", statut: "", joueLe: "", commentaire: "", source: "import" }; Q.cas.push(c); }
          if (o.titre) c.titre = o.titre; if (o.fonction) c.fonction = o.fonction.replace(/^\/+/, "").split("/").filter(Boolean).slice(-1)[0] || o.fonction;
          if (camp) c.campagneId = camp; if (o.testeur) c.testeur = o.testeur; if (o.etapes) c.etapes = o.etapes; if (o.attendu) c.attendu = o.attendu;
          if (statut != null && o.statut) { c.statut = statut; c.joueLe = statut ? (dateImport(o.date, st.M.dateFmt) || today()) : ""; }
        });
      } else if (cible === "anos") {
        const Q = qualiteDe(p);
        E.forEach(o => {
          let a = o.k && Q.anos.find(x => x.ext === o.k);
          if (a) r.maj++; else r.nouveaux++;
          if (simu) return;
          if (!a) { a = { id: uid(), num: Q.anos.reduce((n, x) => Math.max(n, x.num || 0), 0) + 1, titre: "", description: "", gravite: gravDe(o.prio), statut: "nouvelle", env: "Recette", detecteeLe: "", par: "", assigne: "", casId: "", lien: "", corrigeeLe: "", captures: [], ext: o.k || "" }; Q.anos.push(a); }
          a.titre = o.t || o.k || a.titre; if (o.prio) a.gravite = gravDe(o.prio); if (o.qui) a.assigne = o.qui;
          if (o.st) { a.statut = val(o.st) || a.statut; if (["corrigee", "fermee"].includes(a.statut) && !a.corrigeeLe) a.corrigeeLe = dateImport(o.resolu, st.M.dateFmt) || today(); }
          const d = o.cree && (/^\d{4}-\d{2}-\d{2}$/.test(o.cree) ? o.cree : dateImport(o.cree, st.M.dateFmt)); if (d) a.detecteeLe = d; else if (!a.detecteeLe) a.detecteeLe = today();
          if (!a.lien && o.k && /jira|atlassian/i.test(backlogDe(p).url || "") ) a.lien = backlogDe(p).url.replace(/\/(browse|jira).*$/, "").replace(/\/$/, "") + "/browse/" + o.k;
        });
        if (!simu) Q.anomalies.mode = "ici";
      } else {
        const M = mcoDe(p);
        E.forEach(o => {
          let x = o.k && M.backlog.find(y => y.ext === o.k);
          if (x) r.maj++; else r.nouveaux++;
          if (simu) return;
          if (!x) { x = { id: uid(), titre: "", type: typeMcoDe(o.type), source: "autre", sourceId: "", priorite: prioDe(o.prio), estimation: "", statut: "idee", demandeur: "", notes: o.k ? `Importé (${o.k})` : "", creeLe: today(), ext: o.k || "" }; M.backlog.push(x); }
          x.titre = o.t || o.k || x.titre; if (o.type) x.type = typeMcoDe(o.type); if (o.prio) x.priorite = prioDe(o.prio);
          if (o.st) x.statut = val(o.st) || x.statut; if (o.pts != null && o.pts !== "" && isFinite(parseFloat(String(o.pts).replace(",", ".")))) x.estimation = String(o.pts).replace(".", ",");
          if (o.qui && !x.demandeur) x.demandeur = o.qui;
        });
      }
      return r;
    };
    etape1();
  }
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act=im-ouvrir]"); if (!el) return; const p = proj(); if (!p) return;
    if (el.dataset.id === "anos" && qualiteDe(p).anomalies.mode !== "ici") { qualiteDe(p).anomalies.mode = "ici"; save(); render(); }
    ouvrirImport(p, el.dataset.id);
  });

  function santeDe(p) { p.sante = p.sante || {}; p.sante.acceptees = p.sante.acceptees || {}; return p.sante; }
  // Lance tous les contrôles ; une alerte acceptée dont la date de réexamen est passée redevient active
  function bilanSante(p) {
    const t = today(); const pl = p.planning?.methode ? p.planning : null;
    const tl = enTimeline(p); const A = tl ? etapesActives(p) : [];
    const etape = tl && A.length && rangCourant(p, A) < A.length ? etapeCourante(p) : null;
    const finCadrage = (tl && etapesDe(p).actives.includes("cadrage") && datesEtape(p, "cadrage").fin) || "";
    const c = { t, pl, nums: pl ? numerosCopil(pl) : new Map(), ouverts: p.risques.filter(r => !CLOS.has(r.statut)), actions: actionsToutes(p),
      livrables: livrablesDe(p).filter(d => !["valide", "diffuse"].includes(d.statut)), backlog: backlogDe(p).imports.length ? analyseBacklog(p) : null,
      etape, finCadrage, apresCadrage: finCadrage ? finCadrage < t : !!(p.dateDebut && diffJ(p.dateDebut, t) > 30),
      enCours: !!(p.dateDebut && p.dateDebut <= t && (!p.dateFin || p.dateFin >= t)) };
    const acc = santeDe(p).acceptees; const alertes = [], acceptees = [], ok = [], na = [];
    CONTROLES_SANTE.forEach(k => {
      if (!controleApplicable(p, k)) return;
      let r = null;
      try { if (k.si && !k.si(p, c)) { na.push(k); return; } r = k.f(p, c); } catch (e) { console.warn("Bilan de santé :", k.id, e); na.push(k); return; }
      if (!r) { ok.push(k); return; }
      const a = { ...k, ...r, niv: r.niv || k.niv, items: r.items || [] };
      const x = acc[k.id];
      if (x && (!x.revoirLe || x.revoirLe > t)) acceptees.push({ ...a, acc: x }); else alertes.push(a);
    });
    const ordre = { r: 0, o: 1, b: 2 }; alertes.sort((a, b) => ordre[a.niv] - ordre[b.niv]);
    // score : part des contrôles applicables qui passent, chaque contrôle pesant selon sa gravité (🔴 15, 🟠 6, 🔵 2)
    const poidsMax = [...ok, ...alertes, ...acceptees].reduce((n, k) => n + NIV_SANTE[CONTROLES_SANTE.find(x => x.id === k.id).niv].poids, 0);
    const perte = alertes.reduce((n, a) => n + NIV_SANTE[a.niv].poids, 0);
    const score = poidsMax ? Math.max(0, Math.round(100 * (1 - perte / poidsMax))) : 100;
    alertes.forEach(a => { a.gain = poidsMax ? Math.max(0, Math.round(100 * (1 - (perte - NIV_SANTE[a.niv].poids) / poidsMax)) - score) : 0; });
    const nb = niv => alertes.filter(a => a.niv === niv).length;
    return { score, alertes, acceptees, ok, na, r: nb("r"), o: nb("o"), b: nb("b"), niveau: nb("r") ? "faible" : nb("o") ? "moyen" : "bon" };
  }
  // Un seul verdict pour tout le projet : il découle des points rouges / ocre du bilan (le score n'est plus qu'un indice de détail)
  const LIB_SCORE = { bon: window.I18N?.translateText("Dans les clous") || "Dans les clous", moyen: window.I18N?.translateText("À surveiller") || "À surveiller", faible: window.I18N?.translateText("À traiter") || "À traiter" };
  const pastilleSante = (B, titre = true) => `<span class="sante-pill ${B.niveau}" ${titre ? `title="Santé du projet : ${B.r} point(s) à traiter, ${B.o} à surveiller, ${B.b} conseil(s)"` : ""}>🩺 ${LIB_SCORE[B.niveau]}${B.r ? ` · ${B.r}` : ""}</span>`;

  function carteAlerte(p, a, acceptee) {
    const N = NIV_SANTE[a.niv]; const max = 5;
    const lien = it => `<span class="link" data-act="sa-go" data-k="${it.k}" data-id="${esc(it.id || "")}" data-m="${esc(it.m || "")}" data-s="${esc(it.s || "")}"${it.crit ? ` data-crit="${esc(it.crit)}"` : ""}>${esc(tronque(it.lib, 90))}</span>`;
    return `<div class="sante-alerte ${a.niv} ${acceptee ? "acceptee" : ""}">
      <span class="sante-niv" title="${N.nom}">${N.emoji}</span>
      <div style="flex:1;min-width:0">
        <b>${esc(window.I18N?.translateText(a.constat) || a.constat)}</b>
        <div class="sante-pourquoi">💡 ${esc(a.pourquoi)}</div>
        ${a.items.length ? `<ul class="sante-items">${a.items.slice(0, max).map(it => `<li>${lien(it)}</li>`).join("")}${a.items.length > max ? `<li class="muted">… et ${a.items.length - max} autre(s)</li>` : ""}</ul>` : ""}
        ${acceptee ? `<div class="sante-acc">✋ Acceptée le ${fmtDate(a.acc.le)}${a.acc.motif ? ` : « ${esc(a.acc.motif)} »` : ""}${a.acc.revoirLe ? ` · à réexaminer le ${fmtDate(a.acc.revoirLe)}` : ""}</div>` : ""}
      </div>
      <div class="sante-btns">
        ${acceptee ? `<button class="btn ghost small" data-act="sa-reactiver" data-id="${a.id}">↩︎ Réactiver</button>`
          : `<button class="btn small" data-act="sa-go" data-k="page" data-m="${a.go[0]}" data-s="${a.go[1] || ""}">${esc(a.corriger)} →</button>
             <button class="btn ghost small" data-act="sa-accepter" data-id="${a.id}" title="Cette alerte est voulue ou ne peut pas être corrigée pour l'instant">✋ Accepter</button>`}
      </div></div>`;
  }

  function vueSante(p) {
    const B = bilanSante(p);
    const ind = INDICATEURS.find(i => i.id === "sante");
    const conseils = B.alertes.filter(a => a.niv === "b");
    const themes = Object.keys(THEMES_SANTE).map(th => ({ th, L: B.alertes.filter(a => a.theme === th && a.niv !== "b") })).filter(x => x.L.length)
      .sort((x, y) => Math.min(...x.L.map(a => "rob".indexOf(a.niv))) - Math.min(...y.L.map(a => "rob".indexOf(a.niv))));
    const nbControles = CONTROLES_SANTE.filter(k => controleApplicable(p, k)).length - B.na.length;
    return `
      <div class="toolbar cp-tools"><h2 style="margin:0">🩺 Bilan de santé</h2><span class="muted">${nbControles} contrôles sur ce projet${estPetit(p) ? " (petit projet : l'essentiel et les conseils)" : ""} · mis à jour à chaque modification</span><span class="spacer"></span>
        <button class="btn small" data-act="capture">⛶ Mode capture</button></div>
      <button class="btn ghost small cp-exit" data-act="quit-capture">✕ Quitter le mode capture (Échap)</button>
      <div class="sante-tete">
        <div class="sante-score ${B.niveau}"><b>${LIB_SCORE[B.niveau]}</b><small>indice de tenue ${B.score} / 100</small></div>
        <div class="sante-compte">
          <div class="${B.r ? "danger" : ""}"><b>${B.r}</b><span>🔴 à traiter</span></div>
          <div class="${B.o ? "warn" : ""}"><b>${B.o}</b><span>🟠 à surveiller</span></div>
          <div><b>${B.b}</b><span>🔵 conseil${pl_(B.b)}</span></div>
          <div><b>${B.ok.length}</b><span>✅ contrôle${pl_(B.ok.length)} réussi${pl_(B.ok.length)}</span></div>
        </div>
        <div class="sante-courbe"><div class="muted" style="font-size:.78rem;margin-bottom:2px">Évolution semaine après semaine</div>${ind ? courbeTendance(p, ind, 220, 56) : ""}</div>
      </div>
      ${B.alertes.length ? themes.map(({ th, L }) => `<section class="sante-theme"><h3>${THEMES_SANTE[th]}</h3>${L.map(a => carteAlerte(p, a)).join("")}</section>`).join("")
        + (conseils.length ? `<section class="sante-theme" data-pli="sa-conseils"><h3>🔵 ${conseils.length} conseil${conseils.length > 1 ? "s" : ""} de bonne pratique</h3>${conseils.map(a => carteAlerte(p, a)).join("")}</section>` : "")
        : `<div class="empty"><span class="big">🌤️</span>Aucune alerte : le projet est bien tenu. Continue comme ça !</div>`}
      ${B.acceptees.length ? `<section class="sante-theme" data-pli="sa-acceptees"><h3>✋ Alertes acceptées (${B.acceptees.length})</h3><p class="aide-i muted" style="font-size:.84rem;margin:-4px 0 8px">Elles ne comptent pas dans le score jusqu'à leur date de réexamen.</p>${B.acceptees.map(a => carteAlerte(p, a, true)).join("")}</section>` : ""}
      <details class="sante-ok cp-tools"><summary>✅ ${B.ok.length} contrôle${pl_(B.ok.length)} réussi${pl_(B.ok.length)}${B.na.length ? ` · ${B.na.length} sans objet pour ce projet` : ""}</summary>
        <ul>${B.ok.map(k => `<li>✅ ${esc(k.lib)}</li>`).join("")}${B.na.map(k => `<li class="muted">— ${esc(k.lib)} <small>(sans objet : module, planning ou donnée absents)</small></li>`).join("")}</ul></details>
      <p class="aide-i muted cp-tools" style="font-size:.8rem">Le verdict suit les alertes : au moins un point 🔴 = à traiter, au moins un 🟠 = à surveiller, sinon dans les clous. L'indice de tenue (sur 100) mesure la part des contrôles réussis, chacun pesant selon sa gravité (🔴 15, 🟠 6, 🔵 2) : il sert à suivre la tendance. Une alerte acceptée ne compte plus jusqu'à sa date de réexamen.</p>`;
  }

  function tuileSante(p) {
    const B = bilanSante(p);
    return titreTuile("🩺", "Santé du projet", lienTuile("Bilan", `data-act="ck-vue" data-id="sante" data-module="cockpit"`))
      + `<div class="row" style="gap:12px;align-items:center;margin-bottom:8px"><div style="font-size:.84rem"><b class="sante-pill ${B.niveau}">${LIB_SCORE[B.niveau]}</b><div class="muted">${B.r} 🔴 · ${B.o} 🟠 · ${B.b} 🔵</div></div></div>`
      + (B.alertes.length ? B.alertes.slice(0, 3).map(a => `<div class="tu-ligne clic" data-act="sa-go" data-k="page" data-m="${a.go[0]}" data-s="${a.go[1] || ""}"><span>${NIV_SANTE[a.niv].emoji}</span><span style="flex:1;min-width:0"><b>${esc(window.I18N?.translateText(a.constat) || a.constat)}</b></span></div>`).join("")
        : `<p class="muted" style="margin:0">🌤️ Aucune alerte.</p>`)
      + (() => { const e = etapeCoachCourante(p); const x = e && prochainPas(p, e); return x ? `<div class="tu-next clic" data-act="co-ouvrir" data-id="${e.id}"><span>👉</span><span style="flex:1;min-width:0"><small>Prochaine chose à faire · ${e.emoji} ${esc(e.court)}</small><b>${esc(x.lib)}</b></span><span class="muted">›</span></div>` : ""; })();
  }

  function ouvrirAccepterAlerte(p, id) {
    const k = CONTROLES_SANTE.find(x => x.id === id); if (!k) return;
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">✋ Accepter l'alerte</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <p style="margin:0"><b>${esc(k.lib)}</b></p>
        <div class="field"><label>Pourquoi l'accepter ?</label><textarea id="saMotif" rows="3" placeholder="Ex : pas de budget suivi sur ce projet, c'est voulu"></textarea></div>
        <div class="field"><label>À réexaminer le</label><input type="date" id="saRevoir" value="${addJ(today(), 30)}"></div>
        <div class="aide">L'alerte ne compte plus dans le score. À la date de réexamen, elle revient si le problème est toujours là. Laisse la date vide pour l'accepter définitivement.</div>
      </div>
      <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="saOk">✋ Accepter</button></div></div>`);
    setTimeout(() => $("#saMotif")?.focus(), 30);
    $("#saOk").onclick = () => { santeDe(p).acceptees[id] = { motif: $("#saMotif").value.trim(), le: today(), revoirLe: $("#saRevoir").value || "" }; save(); closeModal(); toast("✋ Alerte acceptée"); };
  }

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !el.dataset.act.startsWith("sa-")) return;
    const p = proj(); if (!p) return; const { act, id, k, m, s } = el.dataset;
    if (act === "sa-accepter") { ouvrirAccepterAlerte(p, id); return; }
    if (act === "sa-reactiver") { delete santeDe(p).acceptees[id]; save(); render(); toast("↩︎ Alerte réactivée"); return; }
    if (act !== "sa-go") return;
    document.body.classList.remove("capture");
    if (k === "page" && estEss() && el.classList.contains("td-lien") && ((m === "cockpit" && s === "sante") || (m === "decisions" && s === "actions"))) { // thème « À l'essentiel » : « Écarts à traiter » et « Mes actions »
      const sante = m === "cockpit"; ui.ecran = "projet"; ui.essNav = sante ? "sante" : "actions"; esMine(sante ? "alertes" : "actions"); render(); window.scrollTo(0, 0); return; }
    if (k === "page" && m === "mine") { ui.ecran = "projet"; ui.essEtapeVue = null; esMine(s); render(); window.scrollTo(0, 0); return; } // Ma mission, Mes actions
    if (k === "page") { allerPage(m, s); if (!s) render(); if (el.dataset.crit && estEss()) { ui.critGuide = { lib: el.dataset.crit, p: p.id, sig: esSig() }; render(); } window.scrollTo(0, 0); return; }
    if (k === "risque") ouvrirRisque(id);
    else if (k === "action") { const x = actionsToutes(p).find(y => y.a.id === id); if (x?.r) ouvrirRisque(x.r.id); else ouvrirAction(id); }
    else if (k === "jalon") ouvrirJalon(id);
    else if (k === "decision") ouvrirDecision(id);
    else if (k === "changement") { allerPage("decisions", "changements"); ouvrirChangement(id); }
    else if (k === "statuer") { allerPage("decisions", "decisions"); ouvrirStatuer(id); }
    else if (k === "livrable") { allerPage("livrables", "liste"); ouvrirLivrable(id); }
    else if (k === "cr") { const r = p.planning.reunions.find(y => y.id === id); allerPage("instances", "reunions"); ui.crSel = id; if (r) { crDe(p, r); save(); } render(); window.scrollTo(0, 0); }
  });

  // ─── Tendances : une photo des indicateurs par semaine (p.tendances[lundi]), mise à jour tant que la semaine dure
  const NOTE_METEO = { soleil: 4, nuage: 3, pluie: 2, orage: 1 };
  const METEO_NOTE = { 4: "soleil", 3: "nuage", 2: "pluie", 1: "orage" };
  const INDICATEURS = [
    { id: "sante", emoji: "🩺", nom: "Score de santé", sens: 1, f: p => bilanSante(p).score },
    { id: "meteo", emoji: "🌤️", nom: "Météo générale", sens: 1, f: p => { const F = p.flash?.[lundiDe(today())]; const g = F?.meteo?.global || (p.planning?.reunions || []).filter(r => r.type === "copil" && r.prep?.meteo?.global).sort((a, b) => b.date.localeCompare(a.date))[0]?.prep.meteo.global; return g ? NOTE_METEO[g] : null; } },
    { id: "reel", emoji: "📊", nom: "Avancement réel", unite: "%", sens: 1, f: p => { const A = avancementReel(p); return A ? Math.round(A.reel * 100) : null; } },
    { id: "temps", emoji: "⏳", nom: "Temps écoulé", unite: "%", sens: 0, f: p => { const A = avancementTemps(p); return A ? Math.round(A.pct * 100) : null; } },
    { id: "backlog", emoji: "📈", nom: "Backlog terminé", unite: "%", sens: 1, f: p => { const A = p.backlog?.imports?.length ? analyseBacklog(p) : null; return A ? Math.round(A.pct * 100) : null; } },
    { id: "risques", emoji: "🎯", nom: "Risques ouverts", sens: -1, f: p => statsRisques(p).ouverts.length },
    { id: "critiques", emoji: "🔥", nom: "Risques élevés ou critiques", sens: -1, f: p => statsRisques(p).critiques.length },
    { id: "problemes", emoji: "💥", nom: "Problèmes ouverts", sens: -1, f: p => problemesOuverts(p).length },
    { id: "retard", emoji: "⏰", nom: "Actions en retard", sens: -1, f: p => statsRisques(p).retard.length },
    { id: "glissement", emoji: "↗", nom: "Glissement max. des jalons", unite: " j", sens: -1, f: p => { const J = (p.planning?.jalons || []).filter(j => !j.atteint).map(glissement).filter(g => g > 0); return p.planning ? (J.length ? Math.max(...J) : 0) : null; } },
    { id: "budget", emoji: "💶", nom: "Budget consommé", unite: "%", sens: 0, f: p => opt(p, "budget") && budgetDe(p).lignes.length ? Math.round(totauxBudget(p).conso * 100) : null },
  ];
  function photoSemaine(p) {
    p.tendances = p.tendances || {}; const k = lundiDe(today()); const v = {};
    INDICATEURS.forEach(i => { let x = null; try { x = i.f(p); } catch (_) { x = null; } if (x != null && !Number.isNaN(x)) v[i.id] = x; });
    const avant = JSON.stringify(p.tendances[k] || {}); if (avant === JSON.stringify(v)) return false;
    p.tendances[k] = v; return true;
  }
  // petite courbe d'un indicateur sur les dernières semaines
  function courbeTendance(p, ind, W = 230, H = 56, n = 12) {
    const S = Object.keys(p.tendances || {}).sort().slice(-n).map(k => ({ k, v: p.tendances[k][ind.id] })).filter(x => x.v != null);
    if (S.length < 2) return `<div class="td-vide">${S.length ? "1re semaine : la courbe apparaîtra la semaine prochaine" : "pas encore de donnée"}</div>`;
    const vals = S.map(x => x.v); let min = Math.min(...vals), max = Math.max(...vals);
    if (ind.id === "meteo") { min = 1; max = 4; } else if (ind.unite === "%") { min = Math.min(min, 0); max = Math.max(max, 100); } else { min = Math.min(min, 0); if (max === min) max = min + 1; }
    const x = i => 6 + i * (W - 12) / (S.length - 1); const y = v => H - 8 - (v - min) / (max - min || 1) * (H - 16);
    const pts = S.map((s, i) => `${x(i).toFixed(1)},${y(s.v).toFixed(1)}`).join(" ");
    const d = vals[vals.length - 1] - vals[vals.length - 2]; const bon = ind.sens === 0 || d === 0 ? "neutre" : d * ind.sens > 0 ? "bon" : "mauvais";
    return `<svg class="td-svg ${bon}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution : ${esc(ind.nom)}"><polyline points="${pts}" class="td-ligne"/>${S.map((s, i) => `<circle cx="${x(i)}" cy="${y(s.v)}" r="${i === S.length - 1 ? 3.5 : 2}" class="td-pt"><title>Semaine du ${fmtJM(s.k)} : ${ind.id === "meteo" ? METEO[METEO_NOTE[s.v]]?.[0] : s.v + (ind.unite || "")}</title></circle>`).join("")}</svg>`;
  }
  // Page ouverte par un clic sur la vignette d'un indicateur
  const TD_GO = { sante: ["cockpit", "sante"], meteo: ["cockpit", "flash"], reel: ["planif", "jalons"], temps: ["planif", "hfrise"], backlog: ["backlog"],
    risques: ["risques", "matrice"], critiques: ["risques", "registre"], problemes: ["risques", "problemes"], retard: ["decisions", "actions"], glissement: ["planif", "jalons"], budget: ["budget"] };
  function carteTendance(p, ind, lien = false) {
    const S = Object.keys(p.tendances || {}).sort().map(k => p.tendances[k][ind.id]).filter(v => v != null);
    if (!S.length) return "";
    const v = S[S.length - 1]; const d = S.length > 1 ? v - S[S.length - 2] : 0;
    const cls = ind.sens === 0 || !d ? "" : d * ind.sens > 0 ? "txt-ok" : "txt-danger";
    const val = ind.id === "meteo" ? `${METEO[METEO_NOTE[v]]?.[0] || "—"}` : `${v}${ind.unite || ""}`;
    const delta = !d ? "stable" : ind.id === "meteo" ? (d > 0 ? "s'améliore" : "se dégrade") : `${d > 0 ? "+" : ""}${d}${(ind.unite || "").trim() === "%" ? " pts" : ind.unite || ""} en 1 semaine`;
    const go = lien && TD_GO[ind.id];
    return `<div class="td-carte ${go ? "td-lien" : ""}" ${go ? `data-act="sa-go" data-k="page" data-m="${go[0]}" data-s="${go[1] || ""}" role="link" tabindex="0" title="Ouvrir la page : ${esc(ind.nom)}"` : ""}><div class="row" style="gap:6px"><span>${ind.emoji}</span><b class="td-nom">${esc(ind.nom)}</b><span class="spacer"></span><b class="td-val">${val}</b></div>
      ${courbeTendance(p, ind)}<small class="${cls}">${delta}</small></div>`;
  }
  function vueTendances(p) {
    const n = Object.keys(p.tendances || {}).length; const debut = Object.keys(p.tendances || {}).sort()[0];
    return `
      <div class="toolbar cp-tools"><h2 style="margin:0">📈 Tendances</h2><span class="muted">une photo des indicateurs chaque semaine, prise automatiquement</span><span class="spacer"></span><button class="btn small" data-act="capture">⛶ Mode capture</button></div>
      <div class="copil">
        <div class="cp-head td-entete"><div class="project-emoji" style="width:44px;height:44px;font-size:1.5rem" data-mono="${esc(monoProjet(p))}">${esc(p.emoji)}</div><div><div class="cp-proj">${esc(p.nom)} — Tendances</div><div class="muted">${n} semaine(s) suivie(s)${debut ? ` depuis le ${fmtDate(debut)}` : ""} · situation au ${fmtDate(today())}</div></div></div>
        ${n < 2 ? `<div class="td-histo"><b>Pas encore assez d'historique pour voir une tendance.</b> L'appli prend une photo des indicateurs chaque semaine : les flèches apparaîtront à partir de la 2<sup>e</sup> semaine${debut ? ` (première photo le ${fmtDate(debut)}, prochaine lundi ${fmtDate(addJ(lundiDe(today()), 7))})` : ""}. Rien à faire de ton côté.</div>` : ""}
        <div class="td-grille">${INDICATEURS.map(i => carteTendance(p, i, true)).join("")}</div>
        <p class="aide-i muted" style="font-size:.8rem;margin:10px 0 0">Vert : ça s'améliore · rouge : ça se dégrade, par rapport à la semaine précédente. La photo de la semaine en cours se met à jour jusqu'au dimanche.</p>
      </div>`;
  }
  const lundiDe = d => addJ(d, -((jSem(d) + 6) % 7));
  function flashDe(p, L) {
    p.flash = p.flash || {};
    if (!p.flash[L]) {
      const prec = Object.keys(p.flash).filter(k => k < L).sort().pop();
      const cop = p.planning?.methode ? histoMeteo(p.planning).pop() : null;
      p.flash[L] = { meteo: { ...(prec ? p.flash[prec].meteo : cop?.m || {}) }, faits: "", attention: "", besoins: "", envoyeLe: "" };
    }
    return p.flash[L];
  }
  function donneesFlash(p, L) {
    const fin = addJ(L, 6); const dans = d => d && d >= L && d <= fin; const pl = p.planning?.methode ? p.planning : null; const nums = pl ? numerosCopil(pl) : new Map();
    const ouverts = p.risques.filter(r => !CLOS.has(r.statut));
    const A = actionsToutes(p);
    return {
      fin, av: avancementTemps(p), spr: pl ? sprintEnCours(pl) : null, bl: analyseBacklog(p),
      jalons: pl ? pl.jalons.filter(j => j.date && j.date >= L && j.date <= addJ(L, 34)).sort((a, b) => a.date.localeCompare(b.date)) : [],
      reuSemaine: pl ? pl.reunions.filter(r => !r.annulee && dans(r.date) && !TYPES_REU[r.type]?.agile).sort((a, b) => a.date.localeCompare(b.date)) : [],
      reuSuivante: pl ? pl.reunions.filter(r => !r.annulee && r.date >= addJ(L, 7) && r.date <= addJ(L, 13) && !TYPES_REU[r.type]?.agile).sort((a, b) => a.date.localeCompare(b.date)) : [],
      top: [...problemesOuverts(p), ...ouverts.slice().sort((a, b) => crit(b) - crit(a))].slice(0, 6),
      nbOuverts: ouverts.length, nbPb: problemesOuverts(p).length, nbEleves: ouverts.filter(r => crit(r) >= 6).length,
      sansAction: [...problemesOuverts(p), ...ouverts].filter(r => (crit(r) >= 6 || estProbleme(r)) && !r.actions.some(a => !a.fait)),
      baisse: ouverts.filter(r => { const c0 = critAu(r, addJ(L, -1)); return c0 != null && crit(r) < c0; }),
      nouveaux: p.risques.filter(r => dans(r.creeLe)),
      hausse: ouverts.filter(r => { const c0 = critAu(r, addJ(L, -1)); return c0 != null && crit(r) > c0; }),
      decisions: p.decisions.filter(d => dans(d.date)),
      faites: A.filter(x => x.a.fait && dans(x.a.faitLe)),
      retard: A.filter(x => !x.a.fait && x.a.echeance && x.a.echeance < today()),
      nums,
    };
  }
  function blocFlash(p, L) {
    const F = flashDe(p, L); const D = donneesFlash(p, L); const m = F.meteo;
    const liste = (arr, vide) => arr.length ? `<ul class="fl-list">${arr.map(x => `<li>${x}</li>`).join("")}</ul>` : `<p class="muted fl-vide">${vide}</p>`;
    const axes = Object.keys(AXES_METEO).filter(a => a !== "global" && (a !== "budget" || opt(p, "budget")));
    const T = opt(p, "budget") ? totauxBudget(p) : null;
    return `<div class="copil hslide flash" id="flashPage">
      <div class="cp-head"><div class="project-emoji" style="width:44px;height:44px;font-size:1.5rem" data-mono="${esc(monoProjet(p))}">${esc(p.emoji)}</div>
        <div style="flex:1"><div class="cp-proj">${esc(p.nom)} — Flash report</div><div class="muted">Semaine du ${fmtDate(L)} au ${fmtDate(D.fin)}${p.code ? ` · ${esc(p.code)}` : ""}</div></div>
        <div class="fl-meteo"><span>${m.global ? METEO[m.global][0] : "—"}</span><div><b>${m.global ? METEO[m.global][1] : "Météo à renseigner"}</b><div class="fl-axes">${axes.map(a => `<span>${AXES_METEO[a]} ${m[a] ? METEO[m[a]][0] : "·"}</span>`).join("")}</div></div></div></div>
      <div class="fl-grid">
        <section><h3>📣 Faits marquants de la semaine</h3>${liste(lignes(F.faits).map(esc), "—")}</section>
        <section><h3>⚠️ Points d'attention</h3>${liste(lignes(F.attention).map(esc), "Aucun point d'attention.")}</section>
        <section><h3>⏳ Avancement</h3>${liste([
          D.av ? `Temps écoulé : <b>${Math.round(D.av.pct * 100)} %</b> (${D.av.restants >= 0 ? `J-${D.av.restants}` : `dépassé de ${-D.av.restants} j`})` : "",
          D.spr ? `Sprint en cours : <b>sprint ${D.spr.num}</b> (${fmtJM(D.spr.debut)} → ${fmtJM(D.spr.fin)})` : "",
          D.bl ? `Backlog : <b>${Math.round(D.bl.pct * 100)} % terminé</b>${D.bl.dateFinEstimee ? ` · fin estimée ${fmtJM(D.bl.dateFinEstimee)}` : ""}` : "",
          T && T.prevu ? `Budget : ${Math.round(T.conso * 100)} % consommé · atterrissage ${fmtB(p, T.atterrissage)}${T.ecart > 0 ? ` (<span class="txt-danger">+${fmtB(p, T.ecart)}</span>)` : ""}` : "",
          D.faites.length ? `${D.faites.length} action(s) terminée(s) cette semaine` : "",
        ].filter(Boolean), "—")}</section>
        <section><h3>◆ Jalons (5 semaines)</h3>${liste(D.jalons.map(j => `${j.atteint ? "✔ " : ""}<b>${esc(j.nom)}</b> · ${fmtJM(j.date)} ${badgeGlissement(j)} ${badgeMenace(p, j)}`), "Aucun jalon sur la période.")}</section>
        ${p.planning?.methode ? `<section class="fl-large fl-frise"><h3>📅 Frise du projet <span class="muted fl-res">dates revues · en pointillés, les dates initiales (référence du ${fmtDate(p.planning.referenceLe)})</span></h3>
          ${graphe(w => friseHorizontale(p, Math.max(560, w), { ...ui.hOpts, periode: "projet", initial: true, autres: false }), Math.max(760, Math.min(1100, largeurDispo() - 200)))}
          ${legendeFrise(true)}</section>` : ""}
        <section class="fl-large fl-risques"><h3>🎯 Risques et problèmes <span class="muted fl-res">${[nbTxt(D.nbOuverts, "risque ouvert", "risques ouverts"), D.nbEleves && `${D.nbEleves} élevé${D.nbEleves > 1 ? "s" : ""} ou critique${D.nbEleves > 1 ? "s" : ""}`, D.nbPb && nbTxt(D.nbPb, "problème", "problèmes"), D.sansAction.length && `<span class="txt-danger">${D.sansAction.length} sans action</span>`].filter(Boolean).join(" · ")}</span></h3>
          ${D.top.length ? `<table class="fl-rtab"><tbody>${D.top.map(r => `<tr><td><span class="crit ${niveau(crit(r))} fl-crit">${crit(r)}</span></td>
            <td><b>R${p.risques.indexOf(r) + 1} · ${esc(r.titre || "Sans titre")}</b>${estProbleme(r) ? ` <span class="pill danger">problème</span>` : ""}${D.nouveaux.includes(r) ? ` <span class="pill soft">nouveau</span>` : ""}${D.hausse.includes(r) ? ` <span class="trend up" title="Criticité en hausse cette semaine">▲</span>` : D.baisse.includes(r) ? ` <span class="trend down" title="Criticité en baisse cette semaine">▼</span>` : ""}</td>
            <td class="muted">${esc(r.responsable || "—")}</td>
            <td>${D.sansAction.includes(r) ? `<span class="txt-danger">aucune action en cours</span>` : (() => { const a = r.actions.filter(x => !x.fait).sort((u, v) => (u.echeance || "9999").localeCompare(v.echeance || "9999"))[0]; return a ? `${esc(tronque(a.texte, 60))}${a.echeance ? ` <span class="${a.echeance < today() ? "txt-danger" : "muted"}">· ${fmtJM(a.echeance)}${a.echeance < today() ? " (en retard)" : ""}</span>` : ""}` : `<span class="muted">pas d'action nécessaire</span>`; })()}</td></tr>`).join("")}</tbody></table>`
            : `<p class="muted fl-vide">Aucun risque ouvert.</p>`}</section>
        <section><h3>⚖️ Décisions de la semaine</h3>${liste(D.decisions.map(d => `${STATUTS_DEC[d.statut].emoji} ${esc(d.titre)}`), "Aucune décision cette semaine.")}</section>
        <section><h3>⏰ Actions en retard (${D.retard.length})</h3>${liste(D.retard.slice(0, 5).map(x => `${esc(x.a.texte)} <span class="muted">· ${esc(x.a.responsable || "?")} · ${fmtJM(x.a.echeance)}</span>`), "Aucune action en retard.")}</section>
        <section><h3>🙋 Besoins / demandes</h3>${liste(lignes(F.besoins).map(esc), "Aucune demande particulière.")}</section>
        <section class="fl-large"><h3>➡️ Semaine prochaine</h3>${liste(D.reuSuivante.map(r => `${fmtCourt(r.date)} · ${(TYPES_REU[r.type] || TYPES_REU.libre).emoji} ${esc(titreReu(r, D.nums))}`), "Aucune réunion importante prévue.")}</section>
      </div></div>`;
  }
  function flashTexte(p, L) {
    const F = flashDe(p, L); const D = donneesFlash(p, L); const m = F.meteo;
    const sec = (t, arr) => [``, t, ...(arr.length ? arr.map(x => `- ${x}`) : ["- —"])];
    return [`FLASH REPORT — ${p.nom} — semaine du ${fmtDate(L)}`, `Météo : ${m.global ? METEO[m.global][0] + " " + METEO[m.global][1] : "—"}`,
      ...sec("FAITS MARQUANTS", lignes(F.faits)), ...sec("POINTS D'ATTENTION", lignes(F.attention)),
      ...sec("JALONS", D.jalons.map(j => `${j.nom} · ${fmtDate(j.date)}${glissement(j) ? ` (${glissement(j) > 0 ? "+" : ""}${glissement(j)} j)` : ""}`)),
      ...sec(`RISQUES ET PROBLÈMES (${D.nbOuverts} ouverts${D.nbPb ? `, ${D.nbPb} problème(s)` : ""}${D.sansAction.length ? `, ${D.sansAction.length} sans action` : ""})`, D.top.map(r => { const a = r.actions.filter(x => !x.fait)[0];
        return `R${p.risques.indexOf(r) + 1} ${r.titre}${estProbleme(r) ? " [PROBLÈME]" : ""} (criticité ${crit(r)}${D.hausse.includes(r) ? ", en hausse" : D.baisse.includes(r) ? ", en baisse" : ""}${D.nouveaux.includes(r) ? ", nouveau" : ""})${r.responsable ? ` · ${r.responsable}` : ""} · ${D.sansAction.includes(r) ? "aucune action en cours" : a ? `action : ${a.texte}${a.echeance ? ` (${fmtDate(a.echeance)})` : ""}` : "pas d'action nécessaire"}`; })),
      ...sec("DÉCISIONS DE LA SEMAINE", D.decisions.map(d => `[${STATUTS_DEC[d.statut].nom}] ${d.titre}`)),
      ...sec("BESOINS / DEMANDES", lignes(F.besoins)),
      ...sec("SEMAINE PROCHAINE", D.reuSuivante.map(r => `${fmtCourt(r.date)} · ${titreReu(r, D.nums)}`))].join("\n");
  }
  function vueFlash() {
    const p = proj(); const L = ui.flashSemaine || lundiDe(today()); const F = flashDe(p, L);
    const semaines = [...new Set([lundiDe(today()), ...Object.keys(p.flash || {})])].sort().reverse();
    const choix = axe => `<div class="meteo-row"><span>${AXES_METEO[axe]}</span><div class="meteo-pick">${Object.entries(METEO).map(([k, [e, l]]) => `<button class="${F.meteo[axe] === k ? "on" : ""}" data-act="fl-meteo" data-axe="${axe}" data-id="${k}" title="${l}">${e}</button>`).join("")}</div></div>`;
    return `
      <div class="toolbar cp-tools"><h2 style="margin:0">📰 Flash report</h2>
        <select class="inp" id="flSemaine" style="width:auto">${semaines.map(s => `<option value="${s}" ${s === L ? "selected" : ""}>Semaine du ${fmtDate(s)}${p.flash?.[s]?.envoyeLe ? " · envoyé" : ""}</option>`).join("")}</select>
        ${F.envoyeLe ? `<span class="pill ok">✓ Envoyé le ${fmtJM(F.envoyeLe)}</span><button class="es-lien-txt" data-act="fl-envoye" title="Remet cette semaine en « non envoyé »">Annuler le marquage</button>` : ""}<span class="spacer"></span>
        <label class="row" style="font-size:.85rem;cursor:pointer" title="Rappel dans « À faire aujourd'hui » chaque vendredi"><input type="checkbox" data-act="fl-rappel" ${p.flashRappel ? "checked" : ""}> Rappel le vendredi</label>
        <button class="btn ghost small" data-act="fl-copier">📋 Copier</button><button class="btn ghost small" data-act="fl-mail">✉️ Messagerie</button>
        <button class="btn ghost small" data-act="fl-imprimer">🖨️ Imprimer / PDF</button><button class="btn ghost small" data-act="capture">⛶ Capture</button>
        ${F.envoyeLe ? "" : `<button class="btn small" data-act="fl-envoye">✅ Marquer comme envoyé</button>`}</div>
      <button class="btn ghost small cp-exit" data-act="quit-capture">✕ Quitter le mode capture (Échap)</button>
      <div class="prep-grid cp-tools" style="margin-bottom:16px">
        <section class="panel"><h3>🌤️ Météo de la semaine</h3>${Object.keys(AXES_METEO).filter(a => a !== "budget" || opt(p, "budget")).map(choix).join("")}</section>
        <section class="panel" style="display:grid;gap:10px">
          <label class="field" style="margin:0"><span class="lbl">📣 Faits marquants (un par ligne)</span><textarea class="inp" rows="3" data-fl="faits">${esc(F.faits)}</textarea></label>
          <label class="field" style="margin:0"><span class="lbl">⚠️ Points d'attention</span><textarea class="inp" rows="2" data-fl="attention">${esc(F.attention)}</textarea></label>
          <label class="field" style="margin:0"><span class="lbl">🙋 Besoins / demandes au sponsor</span><textarea class="inp" rows="2" data-fl="besoins">${esc(F.besoins)}</textarea></label>
          <div class="aide">Le reste (avancement, jalons, risques, décisions, actions, semaine prochaine) est rempli automatiquement.</div>
        </section>
      </div>
      ${blocFlash(p, L)}`;
  }

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Livrables & documentation
  // ═══════════════════════════════════════════════════════════════
  const CATS_DOC = { doc: "📘 Documentation projet", specs: "📐 Spécifications", crreu: "📝 CR de réunion", crcopil: "🏛️ CR de copil", manuel: "📗 Manuel utilisateur", tuto: "🎬 Tutoriels", support: "🛟 How-to support", contrat: "📜 Contrat", nda: "🔏 NDA", retex: "🎓 CR de Retex / rétrospective", cdc: "📋 Cahier des charges", sla: "🤝 Contrat de service (SLA)", archi: "🏗️ Dossier d'architecture", exploit: "⚙️ Doc d'exploitation", autre: "📦 Autre" };
  const STATUTS_DOC = { afaire: ["À produire", "soft"], redaction: ["En rédaction", "soft"], relecture: ["En relecture", "warn"], valide: ["Validé", "ok"], diffuse: ["Diffusé", "ok"] };
  const livrablesDe = p => (p.livrables = p.livrables || []);
  // Documents produits automatiquement par l'outil : comptes rendus, CR de RETEX
  function docsAuto(p) {
    const pl = p.planning; const nums = pl ? numerosCopil(pl) : new Map(); const L = [];
    (pl?.reunions || []).filter(r => r.cr && !r.annulee).forEach(r => L.push({ auto: "cr", id: r.id, titre: `CR · ${titreReu(r, nums)} du ${fmtJM(r.date)}`, cat: r.type === "copil" ? "crcopil" : "crreu", statut: realisee(r) ? "diffuse" : "redaction", echeance: r.date, maj: r.cr.diffuseLe || r.date }));
    if ((p.retex || []).length) L.push({ auto: "retex", id: "retex", titre: `CR de Retex / rétrospective (${p.retex.length} enseignement(s))`, cat: "retex", statut: "redaction", maj: p.retex.map(x => x.date).sort().pop() });
    return L;
  }
  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Templates de documents (sous-onglet de Livrables & docs)
  // Chaque modèle produit un document HTML, pré-rempli avec les données du projet,
  // téléchargeable au format Word (.doc), imprimable en PDF, ou ajouté aux livrables.
  // ═══════════════════════════════════════════════════════════════
  Object.assign(ui, { livVue: "liste", tplPhase: "toutes" });
  const VUES_LIV = [{ id: "liste", nom: "Livrables", emoji: "📚" }, { id: "templates", nom: "Templates", emoji: "🧩" }];
  const PHASES_TPL = { cadrage: "🧭 Cadrage", conception: "📐 Conception", recette: "🧪 Recette", deploiement: "🚀 Déploiement", pilotage: "🎛️ Pilotage", cloture: "🏁 Clôture", contrat: "📜 Contractuel" };
  // briques de mise en forme des modèles
  const tC = s => `<p class="consigne">${s}</p>`;                       // consigne à supprimer
  const tUl = L => `<ul>${L.map(x => `<li>${x}</li>`).join("")}</ul>`;
  const tTab = (tete, lignesT, vides = 0) => `<table><thead><tr>${tete.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${lignesT.map(l => `<tr>${l.map(c => `<td>${c ?? ""}</td>`).join("")}</tr>`).join("")}${Array.from({ length: vides }, () => `<tr>${tete.map(() => "<td>&nbsp;</td>").join("")}</tr>`).join("")}</tbody></table>`;
  const tKv = L => `<table class="kv">${L.map(([k, v]) => `<tr><th>${k}</th><td>${v || "&nbsp;"}</td></tr>`).join("")}</table>`;
  const tSign = roles => tTab(["Rôle", "Nom", "Date", "Visa"], roles.map(r => [r, "", "", ""]));
  // données du projet utiles au pré-remplissage (toutes échappées)
  function ctxTpl(p) {
    const role = r => p.interlocuteurs.filter(i => i.role === r).map(i => esc(personne(i.personneId)?.nom || "")).filter(Boolean).join(", ");
    const L = s => lignes(s).map(esc);
    const jalons = (p.planning?.jalons || []).filter(j => j.date).sort((a, b) => a.date.localeCompare(b.date));
    const risques = p.risques.filter(r => !CLOS.has(r.statut)).sort((a, b) => crit(b) - crit(a)).slice(0, 6);
    return {
      nom: esc(p.nom), code: esc(p.code || ""), chef: role("Chef de projet") || role("Directeur de projet"), sponsor: role("Sponsor"), po: role("Product Owner"),
      debut: p.dateDebut ? fmtDate(p.dateDebut) : "", fin: p.dateFin ? fmtDate(p.dateFin) : "", budget: opt(p, "budget") ? esc(fmtMontant(p.budget)) : "",
      description: esc(p.description || "").replace(/\n/g, "<br>"), enjeu: esc(p.enjeu || "").replace(/\n/g, "<br>"),
      objectifs: L(p.objectifs), dedans: L(p.perimetreIn), dehors: L(p.perimetreOut),
      equipe: p.interlocuteurs.map(i => [esc(personne(i.personneId)?.nom || ""), esc(i.role), esc(personne(i.personneId)?.entite || personne(i.personneId)?.service || ""), i.copil ? "Membre du copil" : ""]).filter(x => x[0]),
      jalons: jalons.map(j => [esc(j.nom), fmtDate(j.date), j.atteint ? "Atteint" : "Prévu"]),
      risques: risques.map(r => [esc(r.titre), String(crit(r)), esc(r.actions.filter(a => !a.fait).map(a => a.texte).filter(Boolean).join(" ; ") || "")]),
      retex: (p.retex || []).slice(0, 8).map(x => [esc(x.constat), esc(x.recommandation || "")]),
      // matrice RACI saisie dans Identité › Matrice RACI (colonnes = interlocuteurs du projet)
      raci: (() => {
        const R = raciDe(p); const I = p.interlocuteurs.filter(i => personne(i.personneId));
        return { cols: I.map(i => `${esc(personne(i.personneId).nom)}<br><small>${esc(i.role)}</small>`), lignes: R.activites.map(a => [esc(a.nom), ...I.map(i => `<b>${R.cells[a.id]?.[i.id] || ""}</b>`)]) };
      })(),
      methode: p.planning?.methode ? METHODES[p.planning.methode].nom : "",
    };
  }
  const ouA = (L, consigne) => L.length ? tUl(L) : tC(consigne);
  const TEMPLATES = [
    { id: "cadrage", phase: "cadrage", cat: "doc", emoji: "🧭", nom: "Note de cadrage", desc: "Le document fondateur : pourquoi, quoi, qui, quand, combien. À faire valider par le sponsor.",
      corps: c => [
        ["1. Contexte et enjeux", (c.description ? `<p>${c.description}</p>` : tC("Décrivez la situation actuelle et ce qui motive le projet.")) + (c.enjeu ? `<p><b>Enjeu :</b> ${c.enjeu}</p>` : tC("Quel est l'enjeu principal ? Que se passe-t-il si on ne fait rien ?"))],
        ["2. Objectifs mesurables", ouA(c.objectifs, "3 à 5 objectifs SMART, chacun avec un indicateur et une cible. Ex : « Réduire de 30 % le délai de traitement d'ici juin ».")],
        ["3. Périmètre", `<h3>Inclus</h3>${ouA(c.dedans, "Ce que le projet livre.")}<h3>Exclu</h3>${ouA(c.dehors, "Ce que le projet ne fera pas (aussi important que l'inclus).")}`],
        ["4. Parties prenantes et gouvernance", (c.equipe.length ? tTab(["Nom", "Rôle", "Entité", "Instance"], c.equipe) : tTab(["Nom", "Rôle", "Entité", "Instance"], [], 4)) + tC("Précisez la fréquence du comité de pilotage et qui y décide.")],
        ["5. Planning macro", (c.jalons.length ? tTab(["Jalon", "Date", "État"], c.jalons) : tTab(["Jalon", "Date", "État"], [], 4)) + (c.debut ? `<p>Du <b>${c.debut}</b> au <b>${c.fin || "…"}</b>${c.methode ? ` · méthode ${c.methode}` : ""}.</p>` : "")],
        ["6. Budget et ressources", c.budget ? `<p>Budget alloué : <b>${c.budget}</b></p>` + tC("Détaillez : interne (jours/homme), externe, licences, matériel.") : tC("Budget estimé, ressources internes (jours/homme), prestations externes.")],
        ["7. Principaux risques", (c.risques.length ? tTab(["Risque", "Criticité", "Parade prévue"], c.risques) : tTab(["Risque", "Criticité", "Parade prévue"], [], 3))],
        ["8. Hypothèses et contraintes", tC("Ce qu'on suppose vrai (disponibilité des équipes, outils…) et ce qui s'impose (réglementaire, date butoir, technique).")],
        ["9. Validation", tSign(["Sponsor", "Chef de projet", "Référent métier"])],
      ] },
    { id: "besoin", phase: "cadrage", cat: "specs", emoji: "🗣️", nom: "Expression de besoin", desc: "Ce que veulent les utilisateurs, dans leurs mots, avec des priorités. Base des spécifications.",
      corps: c => [
        ["1. Contexte", c.description ? `<p>${c.description}</p>` : tC("Quel problème les utilisateurs rencontrent-ils aujourd'hui ?")],
        ["2. Utilisateurs concernés", tTab(["Profil", "Nombre", "Ce qu'ils font aujourd'hui", "Ce qui les gêne"], [], 3)],
        ["3. Processus actuel", tC("Décrivez les étapes actuelles (qui fait quoi, avec quel outil). Un schéma suffit souvent.")],
        ["4. Besoins fonctionnels", tTab(["N°", "Besoin (« L'utilisateur doit pouvoir… »)", "Profil", "Priorité (MoSCoW)"], [["B1", "", "", "Must"], ["B2", "", "", "Should"], ["B3", "", "", "Could"]], 3) + tC("Must = indispensable · Should = important · Could = confort · Won't = pas cette fois.")],
        ["5. Besoins non fonctionnels", tUl(["Performance : …", "Sécurité / confidentialité : …", "Accessibilité / ergonomie : …", "Disponibilité : …"])],
        ["6. Contraintes", tC("Réglementaires, techniques (SI existant), calendrier, budget.")],
        ["7. Critères d'acceptation", tC("Comment saura-t-on que le besoin est couvert ? Un critère vérifiable par besoin prioritaire.")],
        ["8. Validation", tSign(["Référent métier", "Product Owner / MOA", "Chef de projet"])],
      ] },
    { id: "entretien", phase: "cadrage", cat: "doc", emoji: "🎙️", nom: "Guide d'entretien utilisateur", desc: "Les questions à poser pendant un entretien, avec la place pour noter les réponses.",
      corps: c => [
        ["Informations", tKv([["Personne interviewée", ""], ["Fonction / service", ""], ["Date", ""], ["Intervieweur", c.chef]])],
        ["1. Introduction (5 min)", tUl(["Présenter le projet et l'objectif de l'entretien", "Rappeler la durée et la confidentialité des réponses", "Demander l'accord pour prendre des notes"])],
        ["2. Son rôle et son quotidien", tUl(["Pouvez-vous décrire votre rôle et vos missions principales ?", "À quoi ressemble une journée type ?", "Quels outils utilisez-vous ?"])],
        ["3. Le processus actuel", tUl(["Comment se passe [l'activité concernée] aujourd'hui, étape par étape ?", "Qui intervient ? Combien de temps cela prend-il ?", "Pouvez-vous me montrer un exemple réel ?"])],
        ["4. Irritants et attentes", tUl(["Qu'est-ce qui vous fait perdre du temps ?", "Quelle est la dernière fois où ça s'est mal passé ?", "Si vous aviez une baguette magique, que changeriez-vous ?", "Qu'est-ce qui marche bien et qu'il faut garder ?"])],
        ["5. Usage futur", tUl(["Comment imaginez-vous utiliser le nouvel outil ?", "Qu'est-ce qui vous ferait dire que le projet est réussi ?", "Quelles inquiétudes avez-vous ?"])],
        ["6. Conclusion (5 min)", tUl(["Y a-t-il un sujet qu'on n'a pas abordé ?", "Qui d'autre devrions-nous rencontrer ?", "Accepteriez-vous de tester les premières versions ?"])],
        ["Synthèse à chaud", tTab(["Besoin / irritant", "Importance (1-3)", "Verbatim"], [], 4)],
      ] },
    { id: "raci", phase: "cadrage", cat: "doc", emoji: "🗂️", nom: "Matrice RACI", desc: "Qui Réalise, qui est Responsable (rend des comptes), qui est Consulté, qui est Informé.",
      corps: c => {
        const legende = ["Légende", tUl(["<b>R</b> : Réalise l'activité", "<b>A</b> : Approuve, rend des comptes (un seul A par ligne)", "<b>C</b> : Consulté avant", "<b>I</b> : Informé après"])];
        // la matrice du projet si elle existe, sinon une trame vierge avec les activités types
        if (c.raci.lignes.length && c.raci.cols.length) return [legende, ["Matrice", tTab(["Activité / livrable", ...c.raci.cols], c.raci.lignes) + tC("Reprise de la matrice RACI saisie dans Cockpit Projet (Identité › Matrice RACI).")]];
        const roles = [...new Set((c.equipe.length ? c.equipe.map(e => e[1]) : ["Sponsor", "Chef de projet", "Référent métier", "Équipe projet"]))].slice(0, 7);
        return [legende, ["Matrice", tTab(["Activité", ...roles], ACTIVITES_TYPES.map(a => [a, ...roles.map(() => "")])) + tC("Astuce : remplissez la matrice dans Identité › Matrice RACI, ce template la reprendra automatiquement.")]];
      } },
    { id: "specs", phase: "conception", cat: "specs", emoji: "📐", nom: "Spécifications fonctionnelles", desc: "Le détail de ce que l'outil fait : règles de gestion, écrans, données, cas d'utilisation.",
      corps: c => [
        ["1. Objet du document", tC("Ce que couvre ce document, et les documents de référence (expression de besoin, note de cadrage).")],
        ["2. Glossaire", tTab(["Terme", "Définition"], [], 3)],
        ["3. Vue d'ensemble", tC("Schéma des processus cibles et des acteurs. Lien avec le périmètre :") + ouA(c.dedans, "Périmètre fonctionnel couvert.")],
        ["4. Cas d'utilisation", tKv([["Identifiant", "UC-01"], ["Acteur", ""], ["Déclencheur", ""], ["Préconditions", ""], ["Scénario nominal", "1. …<br>2. …<br>3. …"], ["Scénarios alternatifs", ""], ["Résultat attendu", ""]]) + tC("Dupliquez ce tableau pour chaque cas d'utilisation.")],
        ["5. Règles de gestion", tTab(["N°", "Règle", "Exemple"], [["RG-01", "", ""], ["RG-02", "", ""]], 2)],
        ["6. Écrans et maquettes", tC("Insérez les maquettes, avec pour chaque champ : libellé, obligatoire, format, valeur par défaut.")],
        ["7. Données", tTab(["Donnée", "Source", "Format", "Règle / contrôle"], [], 3)],
        ["8. Interfaces avec d'autres systèmes", tTab(["Système", "Sens", "Données échangées", "Fréquence"], [], 2)],
        ["9. Exigences non fonctionnelles", tUl(["Performance", "Sécurité et droits d'accès", "RGPD : données personnelles traitées, durée de conservation", "Disponibilité, sauvegarde"])],
        ["10. Traçabilité", tTab(["Besoin", "Cas d'utilisation / règle", "Cas de test"], [], 3)],
        ["Validation", tSign(["Référent métier", "Product Owner / MOA", "MOE / architecte"])],
      ] },
    { id: "us", phase: "conception", cat: "specs", emoji: "🃏", nom: "User story", desc: "Une fonctionnalité vue par l'utilisateur, avec ses critères d'acceptation. Pour les projets agiles.",
      corps: c => [
        ["User story", tKv([["Identifiant", "US-…"], ["En tant que", "[profil utilisateur]"], ["Je veux", "[action]"], ["Afin de", "[bénéfice]"], ["Priorité", ""], ["Estimation", " points"]])],
        ["Critères d'acceptation", tTab(["#", "Étant donné…", "Quand…", "Alors…"], [["1", "", "", ""], ["2", "", "", ""]], 1)],
        ["Règles de gestion et maquette", tC("Règles particulières, cas limites, lien vers la maquette.")],
        ["Definition of Ready", tUl(["☐ La valeur est claire", "☐ Les critères d'acceptation sont écrits", "☐ Elle tient dans un sprint", "☐ Les dépendances sont levées"])],
        ["Definition of Done", tUl(["☐ Développée et revue", "☐ Testée (critères d'acceptation passés)", "☐ Documentée", "☐ Validée par le Product Owner"])],
      ] },
    { id: "plan-recette", phase: "recette", cat: "doc", emoji: "🧪", nom: "Plan et cahier de recette", desc: "Comment on teste, qui teste, quand, et la liste des cas de test.",
      corps: c => [
        ["1. Objectifs et périmètre", ouA(c.dedans, "Fonctionnalités à tester (et celles exclues de la recette).")],
        ["2. Organisation", tTab(["Rôle", "Nom", "Disponibilité"], [["Responsable de recette", c.chef, ""], ["Testeurs métier", "", ""], ["Support technique", "", ""]])],
        ["3. Environnement et jeux de données", tC("Environnement de recette, accès, comptes de test, données anonymisées.")],
        ["4. Planning", tTab(["Étape", "Début", "Fin"], [["Recette fonctionnelle", "", ""], ["Correction des anomalies", "", ""], ["Non-régression", "", ""], ["PV de recette", "", ""]])],
        ["5. Critères d'entrée et de sortie", `<h3>Entrée</h3>${tUl(["Livraison installée et vérifiée", "Cas de test rédigés", "Testeurs disponibles"])}<h3>Sortie</h3>${tUl(["100 % des cas de test exécutés", "0 anomalie bloquante, 0 majeure non acceptée", "Réserves listées dans le PV"])}`],
        ["6. Gestion des anomalies", tTab(["Gravité", "Définition", "Délai de correction"], [["Bloquante", "Empêche un usage essentiel, pas de contournement", ""], ["Majeure", "Gêne forte, contournement possible", ""], ["Mineure", "Gêne faible ou cosmétique", ""]])],
        ["7. Cahier de tests", tTab(["N°", "Fonction", "Étapes", "Résultat attendu", "Obtenu", "OK / KO", "Testeur"], [["CT-01", "", "", "", "", "", ""]], 5)],
      ] },
    { id: "pv-recette", phase: "recette", cat: "doc", emoji: "✅", nom: "PV de recette", desc: "Le procès-verbal qui acte la fin de la recette, avec ou sans réserves.",
      corps: c => [
        ["Objet", `<p>Le présent procès-verbal acte la recette du projet <b>${c.nom}</b>${c.code ? ` (${c.code})` : ""}, version : …</p>`],
        ["Résultats", tKv([["Période de recette", "du … au …"], ["Cas de test exécutés", "… / …"], ["Cas de test réussis", "… %"], ["Anomalies bloquantes ouvertes", ""], ["Anomalies majeures ouvertes", ""], ["Anomalies mineures ouvertes", ""]])],
        ["Décision", tUl(["☐ Recette <b>prononcée sans réserve</b>", "☐ Recette <b>prononcée avec réserves</b> (listées ci-dessous)", "☐ Recette <b>refusée</b> : nouvelle livraison nécessaire"])],
        ["Réserves", tTab(["N°", "Réserve", "Engagement de levée", "Échéance"], [], 3)],
        ["Signatures", tSign(["Référent métier", "Product Owner / MOA", "Chef de projet", "Fournisseur / MOE"])],
      ] },
    { id: "communication", phase: "deploiement", cat: "doc", emoji: "📣", nom: "Plan de conduite du changement", desc: "Qui est impacté, quels messages, par quels canaux et quand. Formation comprise.",
      corps: c => [
        ["1. Analyse d'impact", tTab(["Population", "Nombre", "Ce qui change pour elle", "Impact (faible / moyen / fort)", "Adhésion pressentie"], [], 4)],
        ["2. Messages clés", tUl(["Pourquoi on change : " + (c.enjeu || "…"), "Ce qui change concrètement : …", "Ce que ça apporte à chacun : …", "Où trouver de l'aide : …"])],
        ["3. Plan de communication", tTab(["Quand", "Cible", "Message", "Canal", "Émetteur", "Fait"], [["J-30", "Tous les utilisateurs", "Annonce du projet", "Mail / réunion", c.sponsor, ""], ["J-15", "", "Formation", "", "", ""], ["J0", "", "Mise en service", "", "", ""], ["J+15", "", "Retours et ajustements", "", "", ""]])],
        ["4. Formation", tTab(["Population", "Format (présentiel, vidéo, tuto)", "Durée", "Formateur", "Dates"], [], 3)],
        ["5. Relais et ambassadeurs", tC("Identifiez 1 relais par service : il teste en avant-première et répond aux questions de proximité.")],
        ["6. Mesure de l'adoption", tUl(["Taux d'utilisation à J+30 : …", "Nombre de tickets support : …", "Satisfaction (sondage) : …"])],
      ] },
    { id: "mep", phase: "deploiement", cat: "doc", emoji: "🚀", nom: "Plan de mise en production", desc: "Le déroulé minute par minute de la bascule, avec le retour arrière prévu.",
      corps: c => [
        ["Informations", tKv([["Date et heure de la bascule", ""], ["Responsable de la bascule", c.chef], ["Version déployée", ""], ["Décision Go / No-Go du", ""]])],
        ["1. Prérequis", tUl(["☐ PV de recette signé", "☐ Go / No-Go prononcé", "☐ Sauvegarde réalisée", "☐ Utilisateurs prévenus de l'interruption", "☐ Support renforcé planifié"])],
        ["2. Déroulé", tTab(["Heure", "Étape", "Responsable", "Durée", "Vérification", "Fait"], [["", "Arrêt des accès", "", "", "", ""], ["", "Sauvegarde", "", "", "", ""], ["", "Déploiement", "", "", "", ""], ["", "Tests de bon fonctionnement", "", "", "", ""], ["", "Réouverture des accès", "", "", "", ""], ["", "Communication de fin", "", "", "", ""]])],
        ["3. Retour arrière", tC("Critère de déclenchement (ex : test critique KO après 1 h), qui décide, étapes de restauration, durée estimée.")],
        ["4. Contacts pendant la bascule", tTab(["Rôle", "Nom", "Téléphone"], [["Chef de projet", c.chef, ""], ["Technique", "", ""], ["Métier", "", ""], ["Fournisseur", "", ""]])],
        ["5. Après la bascule", tUl(["Surveillance renforcée pendant … jours", "Point quotidien les 5 premiers jours", "Bilan à J+15"])],
      ] },
    { id: "manuel", phase: "deploiement", cat: "manuel", emoji: "📗", nom: "Manuel utilisateur", desc: "La trame d'un manuel clair : prise en main, tâches courantes, questions fréquentes.",
      corps: c => [
        ["1. Présentation", `<p>${c.description || "À quoi sert l'outil, pour qui."}</p>` + tC("Une phrase sur le bénéfice pour l'utilisateur.")],
        ["2. Accès et connexion", tC("Adresse, identifiants, navigateur conseillé. Une capture de l'écran de connexion.")],
        ["3. L'écran principal", tC("Une capture annotée (numéros 1, 2, 3…) et une légende pour chaque zone.")],
        ["4. Les tâches courantes", tC("Une section par tâche, écrite comme un tuto : un titre en verbe (« Créer une demande »), des étapes numérotées courtes, une capture par étape importante.") + "<h3>4.1 [Tâche]</h3><ol><li>…</li><li>…</li><li>…</li></ol>"],
        ["5. Questions fréquentes", tTab(["Question", "Réponse"], [], 4)],
        ["6. Besoin d'aide ?", tKv([["Support", ""], ["Référent de votre service", ""]])],
      ] },
    { id: "howto", phase: "deploiement", cat: "support", emoji: "🛟", nom: "Fiche How-to support", desc: "Une fiche par incident connu : symptôme, cause, solution, quand escalader.",
      corps: c => [
        ["Fiche", tKv([["Titre", "[Symptôme vu par l'utilisateur]"], ["Application", c.nom], ["Niveau de support", "N1 / N2"], ["Mise à jour le", ""]])],
        ["Symptôme", tC("Ce que voit ou dit l'utilisateur, avec le message d'erreur exact.")],
        ["Cause probable", tC("")],
        ["Résolution", "<ol><li>…</li><li>…</li><li>…</li></ol>"],
        ["Vérification", tC("Comment s'assurer que c'est résolu.")],
        ["Escalade", tKv([["Quand escalader", ""], ["À qui", ""], ["Informations à transmettre", "Capture, heure, identifiant de l'utilisateur, étapes réalisées"]])],
      ] },
    { id: "cr", phase: "pilotage", cat: "crreu", emoji: "📝", nom: "Compte rendu de réunion", desc: "Trame vierge de CR, si vous n'utilisez pas l'éditeur intégré à l'onglet Réunions & copils.",
      corps: c => [
        ["Informations", tKv([["Réunion", ""], ["Date et lieu", ""], ["Animateur", c.chef], ["Rédacteur", ""]])],
        ["Participants", tTab(["Nom", "Rôle", "Présent / excusé"], [], 4)],
        ["Ordre du jour", "<ol><li>…</li><li>…</li><li>…</li></ol>"],
        ["Points abordés", tC("Pour chaque point : les faits, les échanges, la conclusion. Restez factuel.")],
        ["Décisions", tTab(["N°", "Décision", "Décideur"], [], 3)],
        ["Actions", tTab(["Action", "Responsable", "Échéance"], [], 4)],
        ["Prochaine réunion", tC("Date, lieu, sujets prévus.")],
      ] },
    { id: "changement", phase: "pilotage", cat: "doc", emoji: "🔀", nom: "Demande de changement", desc: "Pour toute modification du périmètre, du délai ou du budget : impacts et décision.",
      corps: c => [
        ["Demande", tKv([["N°", "DC-…"], ["Demandeur", ""], ["Date", ""], ["Projet", c.nom]])],
        ["Description", tC("Ce qui est demandé, précisément.")],
        ["Justification", tC("Pourquoi : nouveau besoin, contrainte réglementaire, problème découvert…")],
        ["Impacts", tTab(["Axe", "Impact", "Détail"], [["Périmètre", "", ""], ["Délai", "+ … jours", ""], ["Budget", "+ … €", ""], ["Qualité / risques", "", ""], ["Autres projets", "", ""]])],
        ["Options", tTab(["Option", "Avantages", "Inconvénients"], [["A. Accepter", "", ""], ["B. Refuser", "", ""], ["C. Reporter / adapter", "", ""]])],
        ["Décision", tUl(["☐ Acceptée", "☐ Refusée", "☐ Reportée"]) + tKv([["Décidée par", c.sponsor], ["Date", ""], ["Commentaire", ""]])],
      ] },
    { id: "cloture", phase: "cloture", cat: "doc", emoji: "🏁", nom: "Bilan et PV de clôture", desc: "Objectifs atteints ou non, écarts, enseignements, transfert : on referme proprement le projet.",
      corps: c => [
        ["1. Rappel du projet", `<p>${c.description || "Contexte et objectifs initiaux."}</p>` + tKv([["Dates prévues", c.debut ? `${c.debut} → ${c.fin}` : ""], ["Dates réelles", ""], ["Budget prévu", c.budget], ["Budget consommé", ""]])],
        ["2. Atteinte des objectifs", tTab(["Objectif", "Cible", "Résultat", "Atteint ?"], c.objectifs.length ? c.objectifs.map(o => [o, "", "", ""]) : [], c.objectifs.length ? 0 : 4)],
        ["3. Bilan des jalons", c.jalons.length ? tTab(["Jalon", "Date", "État"], c.jalons) : tC("Jalons prévus et réels, avec les écarts expliqués.")],
        ["4. Enseignements", c.retex.length ? tTab(["Constat", "Recommandation"], c.retex) : tTab(["Constat", "Recommandation"], [], 4)],
        ["5. Transfert et suite", tTab(["Sujet", "Repris par", "Date"], [["Maintenance / support", "", ""], ["Évolutions restantes (backlog)", "", ""], ["Documentation", "", ""], ["Accès et licences", "", ""]])],
        ["6. Prononcé de la clôture", tSign(["Sponsor", "Chef de projet", "Référent métier"])],
      ] },
    { id: "offres", phase: "contrat", cat: "doc", emoji: "⚖️", nom: "Grille d'analyse des offres", desc: "Comparer les réponses des fournisseurs (ou les produits du marché) sur des critères pondérés, puis justifier le choix.",
      corps: c => [
        ["1. Contexte de la consultation", tKv([["Projet", c.nom], ["Objet de l'achat", ""], ["Type", "Prestation de développement / produit du marché (build ou buy)"], ["Date limite de réponse", ""], ["Fournisseurs consultés", ""]])],
        ["2. Critères et pondération", tTab(["Critère", "Poids (%)", "Ce qu'on regarde"], [["Couverture fonctionnelle", "30", "Besoins « Must » couverts, démonstration"], ["Coût total sur 3 ans", "25", "Licences, mise en œuvre, maintenance, interne"], ["Délai et méthode", "15", "Planning proposé, équipe, références"], ["Technique et sécurité", "15", "Hébergement, RGPD, intégration au SI"], ["Solidité du fournisseur", "10", "Taille, pérennité, support"], ["Conditions contractuelles", "5", "Engagements, pénalités, réversibilité"]]) + tC("Ajustez les poids (total 100 %) avant de recevoir les offres.")],
        ["3. Notation (de 0 à 5)", tTab(["Critère", "Poids", "Fournisseur A", "Fournisseur B", "Fournisseur C"], [["Couverture fonctionnelle", "30 %", "", "", ""], ["Coût total sur 3 ans", "25 %", "", "", ""], ["Délai et méthode", "15 %", "", "", ""], ["Technique et sécurité", "15 %", "", "", ""], ["Solidité du fournisseur", "10 %", "", "", ""], ["Conditions contractuelles", "5 %", "", "", ""], ["<b>Note pondérée</b>", "100 %", "", "", ""]])],
        ["4. Points forts et points de vigilance", tTab(["Fournisseur", "Points forts", "Points de vigilance"], [["A", "", ""], ["B", "", ""], ["C", "", ""]])],
        ["5. Négociation", tC("Points négociés (prix, délais, pénalités, réversibilité) et résultat obtenu.")],
        ["6. Recommandation", tC("Fournisseur ou produit retenu et pourquoi, en 3 lignes.") + tSign(["Sponsor", "Chef de projet", "Acheteur", "Référent métier"])],
      ] },
    { id: "nda", phase: "contrat", cat: "nda", emoji: "🔏", nom: "Accord de confidentialité (NDA)", desc: "Une trame de départ, à faire relire et adapter par le service juridique avant tout usage.",
      corps: c => [
        ["Avertissement", tC("Cette trame est un point de départ. Elle doit être relue et validée par le service juridique avant signature.")],
        ["Entre les soussignés", tKv([["Partie 1", "[Société], représentée par …"], ["Partie 2", "[Société], représentée par …"]])],
        ["1. Objet", `<p>Les parties souhaitent échanger des informations confidentielles dans le cadre du projet <b>${c.nom}</b>. Le présent accord fixe les conditions de ces échanges.</p>`],
        ["2. Informations confidentielles", tC("Définition : toute information, quel qu'en soit le support, signalée comme confidentielle ou dont la nature l'impose. Préciser les exclusions usuelles (informations publiques, déjà connues, obtenues légitimement d'un tiers).")],
        ["3. Engagements", tUl(["Utiliser les informations uniquement pour le projet", "Ne les communiquer qu'aux personnes qui en ont besoin, tenues à la même obligation", "Les protéger avec le même soin que ses propres informations", "Les restituer ou les détruire à la fin des échanges"])],
        ["4. Durée", tC("Durée de l'accord et durée de l'obligation de confidentialité après sa fin.")],
        ["5. Droit applicable", tC("Droit applicable et juridiction compétente, à préciser par le service juridique.")],
        ["Signatures", tTab(["Partie", "Nom et fonction", "Date", "Signature"], [["Partie 1", "", "", ""], ["Partie 2", "", "", ""]])],
      ] },
  ];
  // modèles ajoutés avec le profil du projet : make / buy, et versions courtes pour un petit projet
  TEMPLATES.push(
    { id: "cdc", phase: "contrat", cat: "cdc", emoji: "📋", nom: "Cahier des charges", desc: "Le besoin à soumettre aux éditeurs ou aux prestataires : ce qu'on attend, les contraintes et la façon dont les offres seront jugées.",
      corps: c => [
        ["1. Contexte et objectifs", (c.description ? `<p>${c.description}</p>` : tC("Présentez l'entreprise, le contexte et ce qui motive la consultation.")) + ouA(c.objectifs, "Les objectifs du projet, mesurables.")],
        ["2. Périmètre", `<h3>Inclus</h3>${ouA(c.dedans, "Processus, utilisateurs, sites concernés.")}<h3>Exclu</h3>${ouA(c.dehors, "Ce qui n'est pas demandé.")}`],
        ["3. Exigences fonctionnelles", tTab(["N°", "Exigence", "Priorité (indispensable / souhaitable)", "Réponse du fournisseur"], [], 5)],
        ["4. Exigences techniques et de sécurité", tUl(["Hébergement (UE, SaaS ou sur site) et localisation des données", "Authentification (SSO) et gestion des droits", "Interfaces avec les autres applications", "Disponibilité attendue, sauvegardes, plan de reprise", "Conformité RGPD et sécurité (questionnaire à joindre)"])],
        ["5. Exigences de service", tUl(["Niveaux de service (SLA) : disponibilité, délais de prise en charge et de résolution", "Support : horaires, langue, canaux", "Formation et documentation", "Réversibilité en fin de contrat"])],
        ["6. Planning et modalités de réponse", tKv([["Date limite de réponse", ""], ["Soutenances / démonstrations", ""], ["Choix du fournisseur", ""], ["Démarrage souhaité", c.debut], ["Mise en service souhaitée", c.fin], ["Contact", c.chef]])],
        ["7. Critères de choix", tTab(["Critère", "Poids"], [["Couverture fonctionnelle", "30 %"], ["Adéquation technique (intégration, sécurité)", "20 %"], ["Coût total sur 3 ans", "25 %"], ["Solidité de l'éditeur ou du prestataire", "15 %"], ["Réversibilité", "10 %"]]) + tC("Les mêmes critères que la grille de choix du Cockpit (Décisions & actions › Choix de la solution).")],
      ] },
    { id: "sla", phase: "contrat", cat: "sla", emoji: "🤝", nom: "Contrat de service (SLA)", desc: "Les engagements de service de l'éditeur ou du prestataire : disponibilité, support, délais, pénalités. À faire relire par le juriste et l'acheteur.",
      corps: c => [
        ["Avertissement", tC("Trame de départ : à faire relire et valider par le service juridique et les achats avant signature.")],
        ["1. Objet et périmètre", `<p>Niveaux de service applicables à la solution retenue pour le projet <b>${c.nom}</b>.</p>` + tKv([["Fournisseur", ""], ["Service couvert", ""], ["Utilisateurs concernés", ""], ["Durée", ""]])],
        ["2. Disponibilité", tKv([["Taux de disponibilité mensuel", "≥ 99,5 %"], ["Plages de service", "jours ouvrés, 8 h – 19 h"], ["Maintenances planifiées", "prévenues 5 jours avant, hors plages de service"]])],
        ["3. Support et délais", tTab(["Priorité", "Définition", "Prise en charge", "Résolution ou contournement"], [["P1 bloquant", "Service indisponible pour tous", "1 h", "4 h"], ["P2 majeur", "Fonction importante dégradée", "4 h", "2 jours ouvrés"], ["P3 mineur", "Gêne sans blocage", "1 jour ouvré", "10 jours ouvrés"]])],
        ["4. Suivi", tUl(["Rapport mensuel des niveaux de service", "Comité de suivi trimestriel", "Interlocuteur nommé chez le fournisseur"])],
        ["5. Pénalités", tC("Pénalités si les engagements ne sont pas tenus (par exemple un avoir de X % de la redevance mensuelle par point de disponibilité manquant), avec un plafond.")],
        ["6. Données et réversibilité", tUl(["Localisation des données (UE)", "Sauvegardes : fréquence, durée de conservation, tests de restauration", "Restitution des données en fin de contrat : format, délai, coût"])],
        ["Signatures", tSign(["Client", "Fournisseur"])],
      ] },
    { id: "archi", phase: "conception", cat: "archi", emoji: "🏗️", nom: "Dossier d'architecture", desc: "Les choix techniques du développement et leurs raisons : composants, interfaces, sécurité, exploitation.",
      corps: c => [
        ["1. Contexte et exigences", tC("Rappel du besoin et des exigences non fonctionnelles : volumes, performances, disponibilité, sécurité.")],
        ["2. Vue d'ensemble", tC("Schéma des composants et des flux (à insérer).")],
        ["3. Choix techniques", tTab(["Sujet", "Choix", "Pourquoi", "Alternatives écartées"], [["Langage / framework", "", "", ""], ["Base de données", "", "", ""], ["Hébergement", "", "", ""]], 2)],
        ["4. Interfaces", tTab(["Application", "Sens", "Données échangées", "Protocole / fréquence"], [], 3)],
        ["5. Sécurité", tUl(["Authentification et droits", "Données personnelles (RGPD)", "Chiffrement, journalisation"])],
        ["6. Exploitation", tUl(["Environnements (développement, recette, production)", "Déploiement", "Supervision et sauvegardes"])],
        ["7. Validation", tSign(["Architecte", "Responsable sécurité", "Chef de projet"])],
      ] },
    { id: "exploit", phase: "deploiement", cat: "exploit", emoji: "⚙️", nom: "Documentation d'exploitation", desc: "Ce qu'il faut à l'équipe d'exploitation pour faire tourner l'application : installation, supervision, sauvegardes, incidents.",
      corps: c => [
        ["1. Présentation", tKv([["Application", c.nom], ["Responsable applicatif", ""], ["Plages d'utilisation", ""], ["Criticité", ""]])],
        ["2. Architecture et environnements", tTab(["Environnement", "Serveurs / URL", "Accès"], [["Production", "", ""], ["Recette", "", ""]])],
        ["3. Installation et mises à jour", tC("Procédure pas à pas pour déployer une nouvelle version, et pour revenir en arrière.")],
        ["4. Supervision", tTab(["Indicateur", "Seuil d'alerte", "Action"], [], 3)],
        ["5. Sauvegardes et restauration", tKv([["Fréquence", ""], ["Durée de conservation", ""], ["Procédure de restauration", ""], ["Dernier test de restauration", ""]])],
        ["6. Incidents connus", tTab(["Symptôme", "Cause", "Solution"], [], 3)],
        ["7. Contacts", tTab(["Rôle", "Nom", "Contact"], [["Support niveau 2", "", ""], ["Équipe de développement", "", ""]])],
      ] },
    { id: "cadrage-court", phase: "cadrage", cat: "doc", emoji: "🧭", nom: "Note de cadrage (1 page)", desc: "Version courte pour un petit projet : pourquoi, quoi, qui, quand, combien, sur une page.",
      corps: c => [
        ["Pourquoi", (c.enjeu ? `<p>${c.enjeu}</p>` : tC("Le problème à résoudre et ce qu'on y gagne, en 2 ou 3 lignes.")) + ouA(c.objectifs, "2 ou 3 objectifs mesurables.")],
        ["Quoi", `<h3>Inclus</h3>${ouA(c.dedans, "Ce que le projet livre.")}<h3>Exclu</h3>${ouA(c.dehors, "Ce qu'il ne fera pas.")}`],
        ["Qui, quand, combien", tKv([["Sponsor", c.sponsor], ["Chef de projet", c.chef], ["Dates", c.debut ? `${c.debut} → ${c.fin || "…"}` : ""], ["Budget", c.budget], ["Point sponsor", "30 min par mois"]])],
        ["Principaux risques", c.risques.length ? tTab(["Risque", "Criticité", "Action"], c.risques.slice(0, 3)) : tTab(["Risque", "Action"], [], 3)],
        ["Validation", tSign(["Sponsor", "Chef de projet"])],
      ] },
    { id: "pv-simple", phase: "recette", cat: "doc", emoji: "✅", nom: "PV de recette simplifié", desc: "Une demi-page pour acter la recette d'un petit projet, avec ou sans réserves.",
      corps: c => [
        ["Objet", `<p>Recette du projet <b>${c.nom}</b>${c.code ? ` (${c.code})` : ""}, réalisée du … au …</p>`],
        ["Décision", tUl(["☐ Recette <b>prononcée sans réserve</b>", "☐ Recette <b>prononcée avec réserves</b> (ci-dessous)", "☐ Recette <b>refusée</b>"])],
        ["Réserves", tTab(["Réserve", "Levée prévue le"], [], 2)],
        ["Signatures", tSign(["Référent métier", "Chef de projet"])],
      ] },
    { id: "bilan-court", phase: "cloture", cat: "doc", emoji: "🏁", nom: "Bilan de clôture (½ page)", desc: "Version courte pour un petit projet : objectifs atteints, écarts, enseignements, suite.",
      corps: c => [
        ["Objectifs", tTab(["Objectif", "Atteint ?"], c.objectifs.length ? c.objectifs.map(o => [o, ""]) : [], c.objectifs.length ? 0 : 3)],
        ["Délais et budget", tKv([["Dates prévues", c.debut ? `${c.debut} → ${c.fin}` : ""], ["Dates réelles", ""], ["Budget prévu / réel", c.budget ? `${c.budget} / …` : ""]])],
        ["Ce qu'on retient", c.retex.length ? tTab(["Constat", "Recommandation"], c.retex.slice(0, 3)) : tTab(["Constat", "Recommandation"], [], 2)],
        ["Suite", tKv([["Repris par (support, maintenance)", ""], ["Évolutions restantes", ""]])],
        ["Clôture", tSign(["Sponsor", "Chef de projet"])],
      ] },
  );
  const CSS_TPL = `body{font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#1d2433;line-height:1.45;max-width:800px;margin:0 auto}
    h1{color:#1f4e79;font-size:20pt;margin:0 0 4pt} h2{color:#1f4e79;font-size:13.5pt;border-bottom:1.5pt solid #1f4e79;padding-bottom:2pt;margin:18pt 0 6pt} h3{font-size:11.5pt;color:#2b3a55;margin:10pt 0 4pt}
    .sous{color:#5b6475;margin:0 0 12pt} table{border-collapse:collapse;width:100%;margin:4pt 0 8pt} th,td{border:1px solid #b8c2d3;padding:4pt 6pt;text-align:left;vertical-align:top;font-size:10pt}
    th{background:#e8eef6;color:#1f4e79} table.kv th{width:32%} .consigne{color:#7a8597;font-style:italic;background:#f5f7fa;border-left:3pt solid #c5cfdd;padding:3pt 8pt;margin:4pt 0}`;
  // ─── Templates fournis modifiables : S.tplPerso[id] = { nom, desc, sections: [{ titre, auto (n° de la section d'origine ou null), texte }] }, commun à tous les projets
  const tplPersoDe = () => (S.tplPerso = S.tplPerso && typeof S.tplPerso === "object" ? S.tplPerso : {});
  const tplEff = t => { const P = tplPersoDe()[t.id]; return P ? { ...t, nom: P.nom || t.nom, desc: P.desc ?? t.desc, perso: P } : t; };
  // texte saisi : une ligne = un paragraphe, « - » = puce, {{balise}} = valeur du projet
  function texteTpl(p, txt) {
    const V = valeursBalises(p); const val = k => { const v = V[k]; return v == null ? `{{${k}}}` : Array.isArray(v) ? v.join(", ") : v; };
    const html = []; let ul = [];
    const fin = () => { if (ul.length) { html.push(`<ul>${ul.join("")}</ul>`); ul = []; } };
    String(txt || "").split("\n").forEach(l => { const x = esc(l).replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (m, k) => esc(val(k)));
      if (/^\s*[-•]\s+/.test(l)) ul.push(`<li>${x.replace(/^\s*[-•]\s+/, "")}</li>`); else { fin(); if (l.trim()) html.push(`<p>${x}</p>`); } });
    fin(); return html.join("");
  }
  // ─── texte riche des sections (éditeur « Modifier le modèle ») : seules des balises sûres sont gardées
  const TPL_BALISES_OK = new Set(["P", "BR", "B", "STRONG", "I", "EM", "U", "H3", "H4", "UL", "OL", "LI", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD"]);
  function nettoyerHtmlTpl(html) {
    const src = new DOMParser().parseFromString(`<body>${html || ""}</body>`, "text/html").body;
    const out = document.createElement("div");
    const copie = (n, dest) => {
      n.childNodes.forEach(c => {
        if (c.nodeType === 3) { dest.appendChild(document.createTextNode(c.nodeValue)); return; }
        if (c.nodeType !== 1) return;
        let tag = c.tagName; if (/^(SCRIPT|STYLE|META|LINK|TITLE|XML|O:P|IMG|SVG)$/.test(tag)) return;
        // un bloc qui contient d'autres blocs (div autour d'un tableau…) : transparent ; sinon un paragraphe
        if (/^(DIV|SECTION|ARTICLE|BLOCKQUOTE)$/.test(tag)) { if (c.querySelector("p, div, table, ul, ol, h1, h2, h3, h4, h5, h6, li")) { copie(c, dest); return; } tag = "P"; }
        if (/^(H1|H2)$/.test(tag)) tag = "H3"; else if (/^(H5|H6)$/.test(tag)) tag = "H4";
        if (!TPL_BALISES_OK.has(tag)) { copie(c, dest); return; }                     // ex. span, font, a : on garde le texte
        const el = document.createElement(tag);
        if (/^(P|LI|H3|H4)$/.test(tag) && c.classList?.contains("consigne")) el.className = "consigne";
        if (/^(TD|TH)$/.test(tag)) ["colspan", "rowspan"].forEach(a => { const v = +c.getAttribute(a); if (v > 1 && v < 50) el.setAttribute(a, v); });
        // un paragraphe dans un paragraphe (div imbriqués) : on aplatit
        if (tag === "P" && dest.closest?.("p")) { copie(c, dest); dest.appendChild(document.createElement("br")); return; }
        copie(c, el); dest.appendChild(el);
      });
    };
    copie(src, out);
    // le texte posé directement (hors paragraphe) est regroupé en paragraphes
    let groupe = null;
    [...out.childNodes].forEach(n => {
      const enLigne = n.nodeType === 3 || /^(B|STRONG|I|EM|U|BR)$/.test(n.tagName);
      if (!enLigne) { groupe = null; return; }
      if (n.nodeType === 3 && !n.nodeValue.trim() && !groupe) { n.remove(); return; }
      if (!groupe) { groupe = document.createElement("p"); n.before(groupe); } groupe.appendChild(n);
    });
    out.querySelectorAll("p").forEach(el => { if (el.lastChild?.nodeName === "BR" && el.childNodes.length > 1) el.lastChild.remove(); });
    out.querySelectorAll("p, h3, h4, li").forEach(el => { if (!el.textContent.trim() && !el.closest("td, th")) el.remove(); });   // lignes vides : retirées
    out.querySelectorAll("td, th").forEach(el => { if (!el.innerHTML.trim()) el.innerHTML = "&nbsp;"; });
    return out.innerHTML.replace(/<p><br><\/p>$/, "");
  }
  // ancien texte (une ligne = un paragraphe, « - » = puce) → HTML, balises {{…}} laissées telles quelles
  function texteVersHtmlTpl(txt) {
    const html = []; let ul = []; const fin = () => { if (ul.length) { html.push(`<ul>${ul.join("")}</ul>`); ul = []; } };
    String(txt || "").split("\n").forEach(l => { const x = esc(l);
      if (/^\s*[-•]\s+/.test(l)) ul.push(`<li>${x.replace(/^\s*[-•]\s+/, "")}</li>`); else { fin(); if (l.trim()) html.push(`<p>${x}</p>`); } });
    fin(); return html.join("");
  }
  function htmlLibreTpl(p, html) {
    const V = valeursBalises(p);
    return nettoyerHtmlTpl(html).replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (m, k) => { const v = V[k]; return v == null ? m : esc(Array.isArray(v) ? v.join(", ") : v); });
  }
  // trame d'une section d'origine sans les données d'un projet (pour la modifier librement)
  const CTX_VIDE_TPL = { nom: "{{projet}}", code: "{{code}}", chef: "{{chef_de_projet}}", sponsor: "{{sponsor}}", po: "{{product_owner}}", debut: "{{date_debut}}", fin: "{{date_fin}}", budget: "{{budget}}",
    description: "{{description}}", enjeu: "{{enjeu}}", objectifs: [], dedans: [], dehors: [], equipe: [], jalons: [], risques: [], retex: [], raci: { cols: [], lignes: [] }, methode: "{{methode}}" };
  function sectionsTpl(p, t) {
    const base = TEMPLATES.find(x => x.id === t.id) || t; const orig = base.corps(ctxTpl(p)); const P = tplPersoDe()[t.id];
    if (!P) return orig;
    return P.sections.map(x => [esc(x.titre || "Section"), (x.auto != null && orig[x.auto] ? orig[x.auto][1] : "") + (x.html != null ? htmlLibreTpl(p, x.html) : texteTpl(p, x.texte))]);
  }
  // un document HTML dans la langue de l'appli : traduit morceau par morceau (le Word et le PDF ne passent pas par la traduction de l'écran)
  const nomEnLangue = x => (window.I18N && I18N.language !== "fr" && I18N.translateText(x)) || x;
  function enLangueTpl(h) {
    if (!window.I18N || I18N.language === "fr") return h;
    const d = document.createElement("div"); d.innerHTML = h;
    const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT); const L = []; let n; while ((n = w.nextNode())) L.push(n);
    L.forEach(n => { const t = n.nodeValue.trim(); if (!t) return; const tr = I18N.translateText(t); if (tr && tr !== t) n.nodeValue = n.nodeValue.replace(t, tr); });
    return d.innerHTML;
  }
  // document complet (le même sert à l'aperçu, au Word et au PDF)
  function htmlTemplate(p, t) {
    const c = ctxTpl(p); t = tplEff(t);
    return `<h1>${t.nom}</h1><p class="sous">Projet <b>${c.nom}</b>${c.code ? ` · ${c.code}` : ""}${c.chef ? ` · Chef de projet : ${c.chef}` : ""}</p>
      ${tTab(["Version", "Date", "Auteur", "Modification"], [["0.1", fmtDate(today()), c.chef, "Création"]])}
      <p class="consigne">Les textes en gris italique sont des consignes : remplacez-les puis supprimez-les.</p>
      ${sectionsTpl(p, t).map(([h, contenu]) => `<h2>${h}</h2>${contenu}`).join("")}`;
  }
  const nomFichierTpl = (p, t) => `${nomEnLangue(tplEff(t).nom)} - ${p.code || p.nom}`.replace(/[\\/:*?"<>|]+/g, "-") + ".doc";
  // Word ouvre directement un HTML enregistré en .doc (mise en page, titres et tableaux conservés)
  const docWord = (p, t) => `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(nomEnLangue(t.nom))}</title><style>${CSS_TPL}</style></head><body>${enLangueTpl(htmlTemplate(p, t))}</body></html>`;
  function telechargerTemplate(p, t) { t = tplEff(t); telecharger(nomFichierTpl(p, t), "﻿" + docWord(p, t), "application/msword"); toast(`⬇️ « ${t.nom} » téléchargé : ouvre-le avec Word`); }
  function imprimerTemplate(p, t) {
    t = tplEff(t);
    const w = window.open("", "_blank"); if (!w) { toast("Autorise les fenêtres pop-up pour imprimer"); return; }
    w.document.write(`<!doctype html><html lang="${I18N.language === "fr" ? "fr" : "en"}"><head><meta charset="utf-8"><title>${esc(nomEnLangue(t.nom))}</title><style>${CSS_TPL} @page{size:A4;margin:15mm}</style></head><body>${enLangueTpl(htmlTemplate(p, t))}<script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`);
    w.document.close();
  }
  // crée le livrable correspondant et, si possible, range le fichier Word dans documents/
  async function livrableDepuisTemplate(p, t) {
    t = tplEff(t);
    const d = { id: uid(), titre: t.nom, cat: t.cat, statut: "redaction", responsable: ctxTpl(p).chef.split(", ")[0] || "", valideur: "", echeance: "", version: "0.1", lien: "", jalonId: "", notes: `Créé à partir du template « ${t.nom} ».`, fichier: null, maj: today() };
    if (fichier.dir) {
      try {
        const docs = await (await fichier.dir.getDirectoryHandle("documents", { create: true })).getDirectoryHandle(nomFichierProjet(p), { create: true });
        const nom = nomFichierTpl(p, t); const w = await (await docs.getFileHandle(nom, { create: true })).createWritable();
        const f0 = new Blob(["﻿" + docWord(p, t)], { type: "application/msword" }); await w.write(f0); await w.close();
        d.fichier = { nom, taille: f0.size };
      } catch (e) { /* le livrable est créé quand même, sans fichier */ }
    }
    livrablesDe(p).push(d); save();
    toast(d.fichier ? `📚 Livrable créé, fichier Word joint` : `📚 Livrable créé`);
    ui.livVue = "liste"; render(); ouvrirLivrable(d.id);
  }
  function apercuTemplate(p, t) {
    t = tplEff(t);
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">${t.emoji} ${t.nom}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body"><div class="tpl-apercu">${htmlTemplate(p, t)}</div></div>
      <div class="modal-foot"><div class="row"><button class="btn ghost" data-act="tpl-modifier" data-id="${t.id}">✏️ Modifier le modèle</button><button class="btn ghost" data-act="tpl-pdf" data-id="${t.id}">🖨️ Imprimer / PDF</button></div><div class="row"><button class="btn ghost" data-act="tpl-word" data-id="${t.id}">⬇️ Télécharger (Word)</button><button class="btn" data-act="tpl-livrable" data-id="${t.id}">＋ Ajouter aux livrables</button></div></div>`);
  }
  // Fenêtre « Modifier le modèle » : titre, description, sections (renommer, déplacer, retirer),
  // et pour chaque section un texte libre mis en forme : titres, listes, consignes, tableaux, valeurs du projet.
  function editerTemplate(p, t) {
    const orig = t.corps(ctxTpl(p)); const P0 = tplPersoDe()[t.id];
    // la trame copiée dans le texte est dans la langue de l'appli (le texte saisi n'est plus traduit ensuite)
    const dansLaLangue = enLangueTpl;
    const trame = i => { try { return dansLaLangue(nettoyerHtmlTpl(t.corps(CTX_VIDE_TPL)[i]?.[1] || "")); } catch (e) { console.error(e); return nettoyerHtmlTpl(orig[i]?.[1] || ""); } };
    const st = { nom: P0?.nom || t.nom, desc: P0?.desc ?? t.desc, sections: P0 ? P0.sections.map(x => ({ ...x, html: x.html ?? texteVersHtmlTpl(x.texte) })) : orig.map(([h], i) => ({ titre: h.replace(/<[^>]+>/g, ""), auto: i, html: "" })) };
    const apercuAuto = i => { const d = document.createElement("div"); d.innerHTML = dansLaLangue(orig[i]?.[1] || "").replace(/<\/(td|th|p|li|h3)>/g, " · </$1>"); const tx = d.textContent.replace(/\s+/g, " ").replace(/(\s·\s*)+/g, " · ").replace(/\s·\s*$/, "").trim(); return tx.length > 160 ? tx.slice(0, 160) + "…" : tx; };
    const lire = () => { $("#teNom") && (st.nom = $("#teNom").value); $("#teDesc") && (st.desc = $("#teDesc").value);
      document.querySelectorAll("[data-te-i]").forEach(el => { const x = st.sections[+el.dataset.teI]; if (!x) return;
        if (el.dataset.teF === "auto") x.auto = el.checked ? +el.dataset.teO : null; else if (el.dataset.teF === "html") x.html = el.innerHTML; else x[el.dataset.teF] = el.value; }); };
    const bt = (ed, lib, titre, cls = "") => `<button type="button" class="te-b ${cls}" data-ed="${ed}" title="${titre}">${lib}</button>`;
    const barre = () => `<div class="te-barre">
        ${bt("gras", "<b>B</b>", "Gras")}${bt("ital", "<i>I</i>", "Italique")}${bt("soul", "<u>U</u>", "Souligné")}<span class="te-sep"></span>
        ${bt("titre", "Titre", "Sous-titre (ou revenir au texte normal)")}${bt("ul", "• Liste", "Liste à puces")}${bt("ol", "1. Liste", "Liste numérotée")}${bt("consigne", "Consigne", "Texte en gris italique : une consigne à remplacer par le rédacteur")}<span class="te-sep"></span>
        ${bt("tableau", "▦ Tableau", "Insérer un tableau de 3 colonnes")}
        <select class="te-bal" title="Insérer une valeur du projet, remplie automatiquement dans chaque projet"><option value="">{{…}} Valeur du projet</option>${BALISES.map(([k, lib]) => `<option value="${k}">${lib}</option>`).join("")}</select>
        ${bt("net", "Sans mise en forme", "Retirer la mise en forme du texte sélectionné")}
        <span class="te-tab">${bt("lig+", "＋ Ligne", "Ajouter une ligne sous la ligne du curseur")}${bt("col+", "＋ Colonne", "Ajouter une colonne à droite du curseur")}${bt("lig-", "− Ligne", "Retirer la ligne du curseur")}${bt("col-", "− Colonne", "Retirer la colonne du curseur")}${bt("tab-", "Retirer le tableau", "Retirer tout le tableau", "danger")}</span></div>`;
    const sec = (x, i) => { const o = x.auto ?? x.orig; return `<div class="te-sec">
        <div class="row" style="flex-wrap:nowrap;gap:6px"><b class="muted">${i + 1}.</b><input class="inp" data-te-i="${i}" data-te-f="titre" value="${esc(x.titre)}" placeholder="Titre de la section">
          <button class="btn ghost small icon" data-te="haut" data-i="${i}" title="Monter" ${i ? "" : "disabled"}>↑</button><button class="btn ghost small icon" data-te="bas" data-i="${i}" title="Descendre" ${i < st.sections.length - 1 ? "" : "disabled"}>↓</button>
          <button class="x-btn" data-te="suppr" data-i="${i}" title="Retirer la section">✕</button></div>
        ${o != null && orig[o] ? `<div class="te-auto"><label><input type="checkbox" data-te-i="${i}" data-te-f="auto" data-te-o="${o}" ${x.auto != null ? "checked" : ""}><span><b>Garder le contenu proposé</b>, rempli avec le projet : <span class="muted">${esc(apercuAuto(o)) || "consignes et tableau à compléter"}</span></span></label>
          ${x.auto != null ? `<button class="lien-mini" data-te="perso" data-i="${i}" title="Copie la trame proposée (tableaux, consignes) dans ton texte ci-dessous, pour la modifier comme tu veux">Modifier ce contenu</button>` : ""}</div>` : ""}
        <div class="te-ed">${barre()}<div class="te-zone" contenteditable="true" spellcheck="true" data-te-i="${i}" data-te-f="html" placeholder="Ton texte (facultatif) : écris, colle depuis Word, ajoute un tableau…">${nettoyerHtmlTpl(x.html || "")}</div></div></div>`; };
    const corps = () => `
        <div class="field"><label>Nom du modèle</label><input type="text" id="teNom" value="${esc(st.nom)}"></div>
        <div class="field"><label>Description</label><input type="text" id="teDesc" value="${esc(st.desc)}"></div>
        <div class="row" style="margin:14px 0 6px"><b>Sections</b><span class="spacer"></span><button class="lien-mini" data-act="mo-balises">Voir les balises {{…}}</button></div>
        <div class="te-liste">${st.sections.map(sec).join("")}</div>
        <button class="btn ghost small" data-te="ajout" style="margin-top:8px">＋ Ajouter une section</button>
        <div class="aide" style="margin-top:10px">La modification vaut pour <b>tous les projets</b>. Les documents déjà créés ne changent pas.</div>`;
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">✏️ Modifier « ${esc(t.nom)} »</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body" id="teCorps">${corps()}</div>
      <div class="modal-foot">${P0 ? `<button class="btn ghost" id="teReset">↺ Revenir au modèle d'origine</button>` : "<span></span>"}<div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn ghost" id="teApercu">👁️ Enregistrer et voir</button><button class="btn" id="teOk">Enregistrer</button></div></div>`);
    const C = $("#teCorps");
    const redessine = () => { C.innerHTML = corps(); try { if (estEss()) esSansEmojis(C); } catch (_) {} prepare(); };
    // une ligne vide avant et après chaque tableau, pour pouvoir écrire autour
    const prepare = () => C.querySelectorAll(".te-zone table").forEach(tb => { if (!tb.nextElementSibling) tb.insertAdjacentHTML("afterend", "<p><br></p>"); if (!tb.previousElementSibling) tb.insertAdjacentHTML("beforebegin", "<p><br></p>"); });

    prepare();
    // ── éditeur : on retient la zone et la position du curseur (la liste des valeurs prend le focus)
    let zone = null, plage = null;
    const elDe = n => n && (n.nodeType === 1 ? n : n.parentElement);
    const memo = () => { const s = getSelection(); if (!s.rangeCount) return; const z = elDe(s.anchorNode)?.closest?.(".te-zone"); if (z && C.contains(z)) { zone = z; plage = s.getRangeAt(0).cloneRange(); } majTab(); };
    const restaure = () => { if (!zone?.isConnected) return false; zone.focus(); if (plage) { const s = getSelection(); s.removeAllRanges(); s.addRange(plage); } return true; };
    const cellule = () => { const el = elDe(getSelection().anchorNode); const c = el?.closest?.("td, th"); return c && zone?.contains(c) ? c : null; };
    const majTab = () => { const c = cellule(); C.querySelectorAll(".te-ed").forEach(ed => ed.classList.toggle("dans-tab", !!c && ed.contains(c))); };
    const cmd = (c, v = null) => document.execCommand(c, false, v);
    const bloc = () => { const el = elDe(getSelection().anchorNode)?.closest?.("p, h3, h4, li"); return el && zone?.contains(el) ? el : null; };
    const place = (el, tout = false) => { const r = document.createRange(); r.selectNodeContents(el); if (!tout) r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); memo(); };
    const nouvLigne = (tr, apres = true) => { const n = document.createElement("tr"); [...tr.cells].forEach(() => { const td = document.createElement("td"); td.innerHTML = "<br>"; n.appendChild(td); });
      if (tr.parentElement.tagName === "THEAD") { const tb = tr.closest("table").tBodies[0] || tr.closest("table").createTBody(); tb.insertBefore(n, tb.firstChild); } else tr.after(n); return n; };
    const apresTableau = tab => { if (!tab.nextElementSibling) tab.insertAdjacentHTML("afterend", "<p><br></p>"); if (!tab.previousElementSibling) tab.insertAdjacentHTML("beforebegin", "<p><br></p>"); };
    const action = ed => {
      if (!restaure()) { toast("Clique d'abord dans le texte de la section"); return; }
      document.execCommand("defaultParagraphSeparator", false, "p");
      const c = cellule(); const tab = c?.closest("table");
      switch (ed) {
        case "gras": cmd("bold"); break; case "ital": cmd("italic"); break; case "soul": cmd("underline"); break;
        case "ul": cmd("insertUnorderedList"); break; case "ol": cmd("insertOrderedList"); break;
        case "titre": cmd("formatBlock", bloc()?.tagName === "H3" ? "p" : "h3"); break;
        case "consigne": { let b = bloc(); if (!b) { cmd("formatBlock", "p"); b = bloc(); } b?.classList.toggle("consigne"); break; }
        case "net": cmd("removeFormat"); { const b = bloc(); b?.classList.remove("consigne"); if (b && /^H/.test(b.tagName)) cmd("formatBlock", "p"); } break;
        case "tableau": {
          if (c) { toast("Le curseur est déjà dans un tableau : place-le en dehors"); return; }
          const id = "t" + uid().slice(0, 6);
          cmd("insertHTML", `<table data-n="${id}"><thead><tr>${["Colonne 1", "Colonne 2", "Colonne 3"].map(x => `<th>${esc(I18N.translateText(x))}</th>`).join("")}</tr></thead><tbody><tr><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></tbody></table>`);
          const tb = zone.querySelector(`table[data-n="${id}"]`); if (tb) { tb.removeAttribute("data-n"); apresTableau(tb); const th = tb.querySelector("th"); const r = document.createRange(); r.selectNodeContents(th); const s = getSelection(); s.removeAllRanges(); s.addRange(r); memo(); }
          break;
        }
        default: {
          if (!c) { toast("Place le curseur dans une case du tableau"); return; }
          const tr = c.parentElement; const k = c.cellIndex; const lignes = [...tab.rows];
          if (ed === "lig+") place(nouvLigne(tr).cells[0]);
          else if (ed === "col+") { lignes.forEach(l => { const ref = l.cells[Math.min(k, l.cells.length - 1)]; const n = document.createElement(l.parentElement.tagName === "THEAD" ? "th" : "td"); n.innerHTML = l.parentElement.tagName === "THEAD" ? esc(I18N.translateText("Colonne")) : "<br>"; ref ? ref.after(n) : l.appendChild(n); }); place(tr.cells[k + 1], true); }
          else if (ed === "lig-") { if (lignes.length <= 1) { tab.remove(); break; } const autre = lignes[lignes.indexOf(tr) + 1] || lignes[lignes.indexOf(tr) - 1]; tr.remove(); place(autre.cells[Math.min(k, autre.cells.length - 1)]); }
          else if (ed === "col-") { if (tr.cells.length <= 1) { tab.remove(); break; } lignes.forEach(l => l.cells[Math.min(k, l.cells.length - 1)]?.remove()); place(tr.cells[Math.min(k, tr.cells.length - 1)]); }
          else if (ed === "tab-") tab.remove();
        }
      }
      memo();
    };
    // les boutons ne prennent pas le focus : la sélection dans le texte reste en place
    C.addEventListener("mousedown", e => { if (e.target.closest(".te-b")) e.preventDefault(); });
    ["keyup", "mouseup", "input", "focusin"].forEach(ev => C.addEventListener(ev, e => { if (e.target.closest?.(".te-zone")) { if (ev === "focusin") document.execCommand("defaultParagraphSeparator", false, "p"); memo(); } }));
    C.addEventListener("change", e => { const s = e.target.closest(".te-bal"); if (!s || !s.value) return; const k = s.value; s.value = ""; if (!restaure()) { toast("Clique d'abord dans le texte de la section"); return; } cmd("insertText", `{{${k}}}`); memo(); });
    // Tab : case suivante du tableau (une ligne s'ajoute après la dernière case), Maj+Tab : case précédente
    C.addEventListener("keydown", e => {
      if (e.key !== "Tab" || !e.target.closest?.(".te-zone")) return; const c = cellule(); if (!c) return;
      e.preventDefault(); const cases = [...c.closest("table").querySelectorAll("th, td")]; const i = cases.indexOf(c);
      if (e.shiftKey) { if (i > 0) place(cases[i - 1], true); } else if (i < cases.length - 1) place(cases[i + 1], true); else place(nouvLigne(c.parentElement).cells[0]);
    });
    // coller depuis Word, Excel ou une page web : tableaux et listes gardés, le reste de la mise en forme retiré
    C.addEventListener("paste", e => {
      if (!e.target.closest?.(".te-zone")) return; const d = e.clipboardData; if (!d) return;
      const h = d.getData("text/html"), tx = d.getData("text/plain"); e.preventDefault();
      if (h) cmd("insertHTML", nettoyerHtmlTpl(h)); else if (/\n/.test(tx)) cmd("insertHTML", texteVersHtmlTpl(tx)); else cmd("insertText", tx);
      zone?.querySelectorAll("table").forEach(apresTableau); memo();
    });
    C.addEventListener("click", e => {
      const be = e.target.closest(".te-b"); if (be) { const tz = be.closest(".te-ed").querySelector(".te-zone"); if (zone !== tz) { zone = tz; plage = null; } action(be.dataset.ed); return; }
      const b = e.target.closest("[data-te]"); if (!b) return; lire(); const i = +b.dataset.i; const L = st.sections;
      if (b.dataset.te === "haut" && i > 0) [L[i - 1], L[i]] = [L[i], L[i - 1]];
      else if (b.dataset.te === "bas" && i < L.length - 1) [L[i + 1], L[i]] = [L[i], L[i + 1]];
      else if (b.dataset.te === "suppr") { if (L.length <= 1) { toast("Un modèle garde au moins une section"); return; } L.splice(i, 1); }
      else if (b.dataset.te === "ajout") { L.push({ titre: "Nouvelle section", auto: null, html: "" }); }
      else if (b.dataset.te === "perso") { const x = L[i]; if (x.auto == null) return; x.html = trame(x.auto) + (x.html || ""); x.auto = null; toast("Le contenu proposé est maintenant dans ton texte : modifie-le librement"); }
      else return;
      zone = null; plage = null; redessine();
      if (b.dataset.te === "ajout") { const ins = document.querySelectorAll('[data-te-f="titre"]'); ins[ins.length - 1]?.select(); }
      if (b.dataset.te === "perso") C.querySelectorAll(".te-zone")[i]?.focus();
    });
    // garde la trace de la section d'origine même si la case est décochée (pour pouvoir la recocher)
    st.sections.forEach(x => { if (x.auto != null) x.orig = x.auto; });
    const enregistrer = () => {
      lire(); if (!st.nom.trim()) { $("#teNom").focus(); toast("Donne un nom au modèle"); return false; }
      tplPersoDe()[t.id] = { nom: st.nom.trim(), desc: st.desc.trim(), sections: st.sections.map(x => ({ titre: x.titre.trim() || "Section", auto: x.auto ?? null, orig: x.orig ?? x.auto ?? null, html: nettoyerHtmlTpl(x.html || "") })) };
      save(); render(); toast(`Modèle « ${st.nom.trim()} » enregistré`); return true;
    };
    $("#teOk").onclick = () => { if (enregistrer()) closeModal(); };
    $("#teApercu").onclick = () => { if (enregistrer()) apercuTemplate(p, t); };
    if ($("#teReset")) $("#teReset").onclick = () => { if (!confirm(`Revenir au modèle d'origine « ${t.nom} » ? Tes modifications de ce modèle seront perdues.`)) return; delete tplPersoDe()[t.id]; save(); closeModal(); render(); toast("Modèle d'origine rétabli"); };
  }

  // ─── Templates personnels (modèles de l'entreprise) : communs à tous les projets.
  // Fichiers rangés dans documents/templates/, description dans _commun.json (S.modeles).
  const modelesDe = () => (S.modeles = Array.isArray(S.modeles) ? S.modeles : []);
  const ICONES_EXT = { docx: "📘", doc: "📘", dotx: "📘", xlsx: "📗", xls: "📗", xltx: "📗", pptx: "📙", ppt: "📙", potx: "📙", pdf: "📕", md: "📝", txt: "📝" };
  const extDe = nom => (String(nom).match(/\.([a-z0-9]+)$/i)?.[1] || "").toLowerCase();
  const dossierModeles = create => fichier.dir.getDirectoryHandle("documents", { create }).then(d => d.getDirectoryHandle("templates", { create }));
  const nomPropre = s => String(s).replace(/[\\/:*?"<>|]+/g, "-").trim();
  async function fichierModele(m) { return (await (await dossierModeles(false)).getFileHandle(m.fichier.nom)).getFile(); }
  async function ouvrirModele(m) {
    try {
      if (fichier.dir.serveur) { window.open(`/api/fichier?chemin=${encodeURIComponent(`documents/templates/${m.fichier.nom}`)}`, "_blank"); return; }
      const f = await fichierModele(m);
      if (["pdf", "txt", "md", "png", "jpg"].includes(extDe(f.name))) window.open(URL.createObjectURL(f), "_blank");
      else telecharger(f.name, f, f.type || "application/octet-stream");
    } catch (e) { toast("❌ Fichier du template introuvable dans documents/templates"); }
  }
  function editerModele(id) {
    const nouveau = !id; const m = id ? modelesDe().find(x => x.id === id) : { id: uid(), nom: "", phase: "maison", cat: "doc", desc: "", fichier: null };
    let choisi = null;
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">🏢 ${nouveau ? "Ajouter un template" : esc(m.nom)}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="field"><label>Fichier *</label><div class="row"><span id="moFic">${m.fichier ? `${ICONES_EXT[extDe(m.fichier.nom)] || "📄"} ${esc(m.fichier.nom)}` : `<span class="muted">Aucun</span>`}</span><button class="btn ghost small" id="moChoisir">${m.fichier ? "Remplacer" : "📎 Choisir le fichier"}</button></div>
          <div class="aide">Word, Excel, PowerPoint, PDF… Le fichier est copié dans <code>documents/templates/</code> et servira pour tous les projets.</div></div>
        <div class="field"><label>Nom *</label><input type="text" id="moNom" value="${esc(m.nom)}" placeholder="Ex : Note de cadrage (modèle groupe)"></div>
        <div class="two">
          <div class="field"><label>Phase</label><select id="moPhase"><option value="maison" ${m.phase === "maison" ? "selected" : ""}>🏢 Sans phase</option>${Object.entries(PHASES_TPL).map(([k, n]) => `<option value="${k}" ${k === m.phase ? "selected" : ""}>${n}</option>`).join("")}</select></div>
          <div class="field"><label>Catégorie du livrable créé</label><select id="moCat">${Object.entries(CATS_DOC).filter(([c]) => !["crreu", "crcopil"].includes(c) || m.cat === c).map(([c, n]) => `<option value="${c}" ${c === m.cat ? "selected" : ""}>${n}</option>`).join("")}</select></div>
        </div>
        <div class="field"><label>Description</label><input type="text" id="moDesc" value="${esc(m.desc)}" placeholder="À quoi sert ce modèle, quand l'utiliser"></div>
      </div>
      <div class="modal-foot">${nouveau ? "<span></span>" : `<button class="btn danger" id="moDel">🗑️ Retirer</button>`}<div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="moOk">Enregistrer</button></div></div>`);
    $("#moChoisir").onclick = async () => {
      try {
        const [f] = await choisirFichiers(); if (!f) return; choisi = f;
        $("#moFic").textContent = `${ICONES_EXT[extDe(f.name)] || "📄"} ${f.name}`;
        if (!$("#moNom").value.trim()) $("#moNom").value = f.name.replace(/\.[^.]+$/, "");
      } catch (e) { /* annulé */ }
    };
    $("#moOk").onclick = async () => {
      const nom = $("#moNom").value.trim();
      if (!choisi && !m.fichier) { toast("✋ Choisis d'abord le fichier"); return; }
      if (!nom) { $("#moNom").focus(); toast("✋ Donne un nom"); return; }
      if (choisi) {
        try {
          const dir = await dossierModeles(true); let nf = nomPropre(choisi.name);
          if (modelesDe().some(x => x.id !== m.id && x.fichier?.nom === nf)) nf = nf.replace(/(\.[^.]+)?$/, ` (${uid().slice(0, 4)})$1`);
          const w = await (await dir.getFileHandle(nf, { create: true })).createWritable(); await w.write(choisi); await w.close();
          if (m.fichier && m.fichier.nom !== nf) { try { await dir.removeEntry(m.fichier.nom); } catch (e) { /* déjà absent */ } }
          m.fichier = { nom: nf, taille: choisi.size };
          m.balises = remplissable(nf) ? await balisesDuFichier(choisi) : [];
        } catch (e) { toast("❌ Copie du fichier impossible"); return; }
      }
      Object.assign(m, { nom, phase: $("#moPhase").value, cat: $("#moCat").value, desc: $("#moDesc").value.trim(), maj: today() });
      if (nouveau) modelesDe().push(m);
      save(); closeModal(); render(); toast(`🏢 Template « ${nom} » enregistré`);
    };
    $("#moDel")?.addEventListener("click", async () => {
      if (!confirm(`Retirer le template « ${m.nom} » ?\nSon fichier part dans la corbeille de l'appli. Les livrables déjà créés à partir de lui ne changent pas.`)) return;
      try {
        const f = await fichierModele(m);
        const cb = await fichier.dir.getDirectoryHandle("corbeille", { create: true });
        const w = await (await cb.getFileHandle(`${today()} - template - ${m.fichier.nom}`, { create: true })).createWritable(); await w.write(f); await w.close();
        await (await dossierModeles(false)).removeEntry(m.fichier.nom);
      } catch (e) { /* fichier déjà absent : on retire quand même la fiche */ }
      S.modeles = modelesDe().filter(x => x.id !== m.id); save(); closeModal(); render(); toast("🗑️ Template retiré");
    });
  }
  // copie le fichier du template dans les documents du projet et crée le livrable
  async function livrableDepuisModele(p, m) {
    const d = { id: uid(), titre: m.nom, cat: m.cat || "doc", statut: "redaction", responsable: ctxTpl(p).chef.split(", ")[0] || "", valideur: "", echeance: "", version: "0.1", lien: "", jalonId: "", notes: `Créé à partir du template « ${m.nom} ».`, fichier: null, maj: today() };
    try {
      const f0 = await fichierModele(m); const ext = extDe(f0.name);
      let f = f0; try { f = await remplirFichier(p, f0); } catch (e) { console.error(e); toast("⚠️ Balises non remplacées : copie du modèle tel quel"); }
      const nom = nomPropre(`${m.nom} - ${p.code || p.nom}`) + (ext ? "." + ext : "");
      const docs = await (await fichier.dir.getDirectoryHandle("documents", { create: true })).getDirectoryHandle(nomFichierProjet(p), { create: true });
      const w = await (await docs.getFileHandle(nom, { create: true })).createWritable(); await w.write(f); await w.close();
      d.fichier = { nom, taille: f.size };
    } catch (e) { toast("❌ Fichier du template introuvable : livrable créé sans fichier"); }
    livrablesDe(p).push(d); save();
    if (d.fichier) toast("📚 Livrable créé, copie du template jointe");
    ui.livVue = "liste"; render(); ouvrirLivrable(d.id);
  }
  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Balises {{…}} dans les templates personnels (publipostage)
  // Un .docx / .xlsx / .pptx est une archive zip de fichiers XML : on la lit, on remplace les balises
  // dans le texte, puis on la réécrit (sans compression). Les fichiers texte (.txt, .md, .csv, .html) sont remplacés directement.
  // ═══════════════════════════════════════════════════════════════
  const EXT_OOXML = ["docx", "dotx", "docm", "xlsx", "xltx", "xlsm", "pptx", "potx", "pptm"];
  const EXT_TEXTE = ["txt", "md", "csv", "html", "htm"];
  const remplissable = nom => EXT_OOXML.includes(extDe(nom)) || EXT_TEXTE.includes(extDe(nom));
  const zipPossible = () => typeof DecompressionStream === "function";
  // valeurs des balises pour un projet (texte brut ; les listes sont des tableaux)
  function valeursBalises(p) {
    const role = re => p.interlocuteurs.filter(i => re.test(i.role || "")).map(i => personne(i.personneId)?.nom).filter(Boolean).join(", ");
    const pl = p.planning?.methode ? p.planning : null; const t = today();
    const prochain = pl ? pl.jalons.filter(j => j.date && !j.atteint && j.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0] : null;
    const mep = pl ? jalonMEP(p) : null; const et = etapesActives(p).length ? etapeCourante(p) : null;
    return {
      projet: p.nom || "", code: p.code || "",
      chef_de_projet: role(/chef de projet|directeur de projet/i), sponsor: role(/sponsor/i), product_owner: role(/product owner/i),
      date_debut: p.dateDebut ? fmtDate(p.dateDebut) : "", date_fin: p.dateFin ? fmtDate(p.dateFin) : "", date_du_jour: fmtDate(t),
      description: p.description || "", enjeu: p.enjeu || "",
      objectifs: lignes(p.objectifs), perimetre_inclus: lignes(p.perimetreIn), perimetre_exclu: lignes(p.perimetreOut),
      budget: opt(p, "budget") ? fmtMontant(p.budget) : "", methode: pl ? METHODES[pl.methode].nom : "", etape: et ? et.nom : "",
      prochain_jalon: prochain ? `${prochain.nom} (${fmtDate(prochain.date)})` : "", mise_en_production: mep ? fmtDate(mep.date) : "",
    };
  }
  const BALISES = [
    ["projet", "Nom du projet"], ["code", "Code du projet"], ["chef_de_projet", "Chef de projet"], ["sponsor", "Sponsor"], ["product_owner", "Product Owner"],
    ["date_debut", "Date de début"], ["date_fin", "Date de fin"], ["date_du_jour", "Date du jour"], ["description", "Description"], ["enjeu", "Enjeu"],
    ["objectifs", "Objectifs mesurables (liste)"], ["perimetre_inclus", "Périmètre inclus (liste)"], ["perimetre_exclu", "Périmètre exclu (liste)"],
    ["budget", "Budget"], ["methode", "Méthode"], ["etape", "Étape en cours"], ["prochain_jalon", "Prochain jalon et sa date"], ["mise_en_production", "Date de mise en production"],
  ];
  // ─── zip minimal (lecture : stockée ou « deflate » ; écriture : stockée)
  const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = u => { let c = 0xffffffff; for (let i = 0; i < u.length; i++) c = CRC_T[(c ^ u[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  async function inflerBrut(u) { const s = new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate-raw")); return new Uint8Array(await new Response(s).arrayBuffer()); }
  async function lireZip(buf) {
    const u = new Uint8Array(buf); const v = new DataView(buf); let e = -1;
    for (let i = u.length - 22; i >= Math.max(0, u.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error("archive illisible");
    const n = v.getUint16(e + 10, true); let o = v.getUint32(e + 16, true); const L = [];
    for (let k = 0; k < n; k++) {
      const meth = v.getUint16(o + 10, true), cs = v.getUint32(o + 20, true), ln = v.getUint16(o + 28, true), lx = v.getUint16(o + 30, true), lc = v.getUint16(o + 32, true), lo = v.getUint32(o + 42, true);
      const nom = new TextDecoder().decode(u.subarray(o + 46, o + 46 + ln));
      const debut = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true); const brut = u.subarray(debut, debut + cs);
      L.push({ nom, data: meth === 8 ? await inflerBrut(brut) : brut.slice() });
      o += 46 + ln + lx + lc;
    }
    return L;
  }
  function ecrireZip(L) {
    const enc = new TextEncoder(); const parts = [], centre = []; let o = 0;
    const h = (n, ...champs) => { const b = new DataView(new ArrayBuffer(n)); let i = 0; champs.forEach(([t, x]) => { if (t === 4) b.setUint32(i, x, true); else b.setUint16(i, x, true); i += t; }); return new Uint8Array(b.buffer); };
    L.forEach(f => {
      const nom = enc.encode(f.nom); const crc = crc32(f.data); const t = f.data.length;
      parts.push(h(30, [4, 0x04034b50], [2, 20], [2, 0x0800], [2, 0], [2, 0], [2, 0x21], [4, crc], [4, t], [4, t], [2, nom.length], [2, 0]), nom, f.data);
      centre.push(h(46, [4, 0x02014b50], [2, 20], [2, 20], [2, 0x0800], [2, 0], [2, 0], [2, 0x21], [4, crc], [4, t], [4, t], [2, nom.length], [2, 0], [2, 0], [2, 0], [2, 0], [4, 0], [4, o]), nom);
      o += 30 + nom.length + t;
    });
    const tc = centre.reduce((n, x) => n + x.length, 0);
    return new Blob([...parts, ...centre, h(22, [4, 0x06054b50], [2, 0], [2, 0], [2, L.length], [2, L.length], [4, tc], [4, o], [2, 0])]);
  }
  // parties XML qui contiennent du texte visible
  const partieTexte = (ext, nom) => /^(word\/(document|header\d*|footer\d*|footnotes|endnotes)\.xml|xl\/(sharedStrings|worksheets\/sheet\d+)\.xml|ppt\/(slides\/slide\d+|notesSlides\/notesSlide\d+)\.xml)$/.test(nom);
  const escXml = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // une balise peut être découpée par Word en plusieurs morceaux (« {{pro</w:t></w:r><w:r><w:t>jet}} ») :
  // on la reconnaît malgré les balises XML intermédiaires, et on garde ces dernières pour que le fichier reste valide
  const RX_BALISE_XML = /\{(?:<[^>]+>)*\{((?:<[^>]+>|[^<{}])*?)\}(?:<[^>]+>)*\}/g;
  const cleBalise = brut => brut.replace(/<[^>]+>/g, "").trim().toLowerCase();
  function remplacerXml(xml, V, ext) {
    const word = /^do[ct]/.test(ext);
    return xml.replace(RX_BALISE_XML, (m, dedans) => {
      const k = cleBalise(dedans); if (!(k in V)) return m;
      const tags = (m.match(/<[^>]+>/g) || []).join("");
      const val = V[k]; const txt = Array.isArray(val) ? (word ? val.map(escXml).join('</w:t><w:br/><w:t xml:space="preserve">') : val.map(escXml).join(" • ")) : escXml(val);
      return txt + tags;
    });
  }
  function balisesDansXml(xml) { const s = new Set(); for (const m of xml.matchAll(RX_BALISE_XML)) s.add(cleBalise(m[1])); return s; }
  // renvoie un nouveau fichier (Blob) rempli avec les valeurs du projet
  async function remplirFichier(p, f) {
    const ext = extDe(f.name); const V = valeursBalises(p);
    if (EXT_TEXTE.includes(ext)) {
      const html = ext.startsWith("htm"); const txt = await f.text();
      return new Blob([txt.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (m, k) => { k = k.toLowerCase(); if (!(k in V)) return m; const v = Array.isArray(V[k]) ? V[k].join(html ? "<br>" : "\n") : V[k]; return html ? (Array.isArray(V[k]) ? V[k].map(esc).join("<br>") : esc(v)) : v; })], { type: f.type || "text/plain" });
    }
    if (!EXT_OOXML.includes(ext) || !zipPossible()) return f;
    const L = await lireZip(await f.arrayBuffer()); const dec = new TextDecoder(), enc = new TextEncoder();
    L.forEach(x => { if (partieTexte(ext, x.nom)) x.data = enc.encode(remplacerXml(dec.decode(x.data), V, ext)); });
    return ecrireZip(L);
  }
  // balises trouvées dans un fichier (pour l'afficher sur la carte du template)
  async function balisesDuFichier(f) {
    const ext = extDe(f.name); const s = new Set();
    try {
      if (EXT_TEXTE.includes(ext)) for (const m of (await f.text()).matchAll(/\{\{\s*([a-z_]+)\s*\}\}/gi)) s.add(m[1].toLowerCase());
      else if (EXT_OOXML.includes(ext) && zipPossible()) { const dec = new TextDecoder(); (await lireZip(await f.arrayBuffer())).filter(x => partieTexte(ext, x.nom)).forEach(x => balisesDansXml(dec.decode(x.data)).forEach(b => s.add(b))); }
    } catch (e) { console.error(e); }
    return [...s];
  }
  // fenêtre (i) : les balises possibles, à copier, avec leur valeur pour le projet ouvert
  function ouvrirAideBalises(p) {
    const V = valeursBalises(p); const aff = v => Array.isArray(v) ? v.join(" • ") : v;
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">ℹ️ Balises pour vos templates</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <p style="margin-top:0">Dans votre modèle <b>Word, Excel ou PowerPoint</b> (ou un fichier texte), écrivez une balise entre doubles accolades là où vous voulez une valeur du projet. Avec <b>＋ Livrable</b> ou <b>⬇️ Rempli</b>, chaque balise est remplacée par la valeur du projet ; votre modèle d'origine ne change pas.</p>
        <div class="bal-ex">Projet : <b>{{projet}}</b> ({{code}}) · Chef de projet : <b>{{chef_de_projet}}</b> · Du {{date_debut}} au {{date_fin}}</div>
        <table class="bal-tab"><thead><tr><th>Balise</th><th>Contenu</th><th>Pour « ${esc(p.nom)} »</th><th></th></tr></thead><tbody>
          ${BALISES.map(([k, lib]) => `<tr><td><code>{{${k}}}</code></td><td>${lib}</td><td class="muted">${esc(aff(V[k])) || "<i>vide</i>"}</td><td><button class="btn ghost small" data-act="mo-copier" data-id="{{${k}}}" title="Copier la balise">📋</button></td></tr>`).join("")}
        </tbody></table>
        <div class="aide">💡 Tapez ou collez chaque balise <b>d'un seul trait</b>. Les listes (objectifs, périmètre) donnent une ligne par élément dans Word, et des puces « • » dans Excel et PowerPoint. Une balise inconnue est laissée telle quelle. Les PDF ne peuvent pas être remplis.</div>
      </div>`);
  }
  function blocMesTemplates(p, deja) {
    const L = modelesDe().filter(m => ui.tplPhase === "toutes" || ui.tplPhase === "maison" || m.phase === ui.tplPhase);
    if (!["toutes", "maison"].includes(ui.tplPhase) && !L.length) return "";
    const carte = m => `<div class="tpl-carte tpl-maison">
        <div class="tpl-tete clic" data-act="mo-ouvrir" data-id="${m.id}"><span class="tpl-ico">${ICONES_EXT[extDe(m.fichier?.nom)] || "📄"}</span><div style="flex:1;min-width:0"><b>${esc(m.nom)}</b><div class="muted">${m.phase !== "maison" ? PHASES_TPL[m.phase] + " · " : ""}${esc(m.fichier?.nom || "")}</div></div>${deja.has(m.nom) ? `<span class="pill ok" title="Un livrable porte déjà ce nom">✓ Suivi</span>` : ""}</div>
        <p>${esc(m.desc) || `<span class="muted">${CATS_DOC[m.cat] || ""}</span>`}</p>
        ${m.balises?.length ? (() => { const inc = m.balises.filter(b => !BALISES.some(([k]) => k === b)); return `<div class="bal-info"><span class="pill soft" title="${esc(m.balises.map(b => `{{${b}}}`).join(" "))}">🏷️ ${m.balises.length} balise(s)</span>${inc.length ? `<span class="pill warn" title="Balise(s) inconnue(s), laissée(s) telle(s) quelle(s)">⚠️ ${inc.map(b => `{{${esc(b)}}}`).join(" ")}</span>` : ""}</div>`; })() : ""}
        <div class="tpl-actions"><button class="btn ghost small icon" data-act="mo-edit" data-id="${m.id}" title="Modifier ou retirer">✏️</button>
          <button class="btn ghost small" data-act="mo-ouvrir" data-id="${m.id}">📂 Ouvrir</button>
          ${remplissable(m.fichier?.nom) ? `<button class="btn ghost small" data-act="mo-rempli" data-id="${m.id}" title="Télécharger une copie où les balises {{…}} sont remplacées par les valeurs du projet">⬇️ Rempli</button>` : ""}
          <button class="btn small" data-act="mo-livrable" data-id="${m.id}" title="Créer le livrable avec une copie du fichier">＋ Livrable</button></div></div>`;
    return `<div class="row tpl-phase" style="gap:10px"><h3 style="margin:0;font-size:inherit;color:inherit">🏢 Mes templates</h3><button class="bal-i" data-act="mo-balises" title="Balises {{…}} pour intégrer les valeurs du projet dans vos templates" aria-label="Balises disponibles">i</button><span class="muted" style="font-size:.8rem;font-weight:400">les modèles de votre entreprise, pour tous les projets</span><span class="spacer"></span>${fichier.dir ? `<button class="btn small" data-act="mo-ajout">＋ Ajouter un template</button>` : ""}</div>
      ${L.length ? `<div class="tpl-grille">${L.map(carte).join("")}</div>` : `<div class="tpl-vide">${fichier.dir ? `Ajoutez ici les modèles de votre entreprise (Word, Excel, PowerPoint, PDF…). <b>＋ Livrable</b> en fera une copie pour le projet, rangée avec ses documents. Pour y intégrer des valeurs du projet, utilisez des balises comme <code>{{projet}}</code> : voir le bouton <b>i</b>.` : "Choisissez un dossier de données pour pouvoir ajouter vos propres templates."}</div>`}`;
  }
  function vueTemplates() {
    const p = proj();
    const deja = new Set(livrablesDe(p).map(d => d.titre));
    const L = TEMPLATES.filter(t => ui.tplPhase === "toutes" || t.phase === ui.tplPhase);
    const carte = t0 => { const t = tplEff(t0); return `<div class="tpl-carte ${t.perso ? "tpl-perso" : ""}">
        <div class="tpl-tete clic" data-act="tpl-apercu" data-id="${t.id}"><span class="tpl-ico">${t.emoji}</span><div style="flex:1;min-width:0"><b>${t.nom}</b><div class="muted">${CATS_DOC[t.cat]}</div></div>${deja.has(t.nom) ? `<span class="pill ok" title="Un livrable porte déjà ce nom">✓ Suivi</span>` : ""}</div>
        <p>${t.perso ? `<span class="pill soft" title="Modèle modifié par vous ; « Modifier » permet de revenir à l'original">modifié</span> ` : ""}${esc(t.desc)}</p>
        <div class="tpl-actions">
          <button class="btn ghost small" data-act="tpl-modifier" data-id="${t.id}" title="Modifier le modèle (titre, sections, textes)">✏️ Modifier</button>
          <button class="btn ghost small" data-act="tpl-apercu" data-id="${t.id}">👁️ Aperçu</button>
          <button class="btn ghost small" data-act="tpl-word" data-id="${t.id}" title="Télécharger au format Word">⬇️ Word</button>
          <button class="btn small" data-act="tpl-livrable" data-id="${t.id}" title="Créer le livrable et joindre le fichier Word">＋ Livrable</button></div></div>`; };
    const phases = Object.keys(PHASES_TPL).filter(ph => L.some(t => t.phase === ph));
    return `
      <div class="toolbar"><h2 style="margin:0">🧩 Templates de documents</h2><span class="muted">vos modèles et des modèles pré-remplis avec les informations du projet</span></div>
      <div class="chips"><button class="chip ${ui.tplPhase === "toutes" ? "on" : ""}" data-act="tpl-phase" data-id="toutes">Toutes les phases</button><button class="chip ${ui.tplPhase === "maison" ? "on" : ""}" data-act="tpl-phase" data-id="maison">🏢 Mes templates <span class="n">${modelesDe().length}</span></button>${Object.entries(PHASES_TPL).map(([k, n]) => `<button class="chip ${ui.tplPhase === k ? "on" : ""}" data-act="tpl-phase" data-id="${k}">${n} <span class="n">${TEMPLATES.filter(t => t.phase === k).length}</span></button>`).join("")}</div>
      <p class="aide" style="margin:0 0 14px">💡 <b>Aperçu</b> pour lire le modèle · <b>Word</b> pour le télécharger et l'éditer · <b>＋ Livrable</b> pour l'ajouter à la liste des livrables, avec le fichier Word joint dans le dossier <code>documents/</code>. Le nom, l'équipe, les objectifs, le périmètre, les jalons et les risques du projet sont repris automatiquement.</p>
      ${blocMesTemplates(p, deja)}
      ${phases.length ? `<h3 class="tpl-phase" style="margin-top:22px">🧩 Templates fournis</h3>` : ""}
      ${phases.map(ph => `<h3 class="tpl-phase tpl-sousphase">${PHASES_TPL[ph]}</h3><div class="tpl-grille">${L.filter(t => t.phase === ph).map(carte).join("")}</div>`).join("")}`;
  }

  function vueLivrables() { return ui.livVue === "templates" ? vueTemplates() : vueLivrablesListe(); }
  function vueLivrablesListe() {
    const p = proj(); const t = today();
    const tous = [...livrablesDe(p), ...docsAuto(p)];
    const L = tous.filter(d => ui.docFiltre === "tous" || d.cat === ui.docFiltre);
    const manuels = livrablesDe(p);
    const retard = manuels.filter(d => d.echeance && d.echeance < t && !["valide", "diffuse"].includes(d.statut));
    const prochain = p.planning?.methode ? p.planning.jalons.filter(j => j.date && !j.atteint && j.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0] : null;
    const pourJalon = prochain ? manuels.filter(d => d.jalonId === prochain.id) : [];
    const ligne = d => {
      const late = d.echeance && d.echeance < t && !["valide", "diffuse"].includes(d.statut) && !d.auto;
      const [lib, cls] = STATUTS_DOC[d.statut] || STATUTS_DOC.afaire;
      return `<div class="doc-row ${d.auto ? "auto" : ""}">
        <div class="clic" style="min-width:0" data-act="${d.auto ? "dl-auto" : "dl-edit"}" data-k="${d.auto || ""}" data-id="${d.id}"><b>${esc(d.titre)}</b>${d.version ? ` <span class="muted">v${esc(d.version)}</span>` : ""}${d.auto ? ` <span class="pill soft" title="Produit par Cockpit Projet">auto</span>` : ""}${d.responsable || d.valideur ? `<span class="muted doc-pers">${d.responsable ? `👤 ${esc(d.responsable)}` : ""}${d.responsable && d.valideur ? " · " : ""}${d.valideur ? `valideur ${esc(d.valideur)}` : ""}</span>` : ""}</div>
        <span class="pill ${cls}">${lib}</span>
        <span class="${late ? "txt-danger" : "muted"}" style="font-size:.84rem;white-space:nowrap">${d.echeance ? fmtJM(d.echeance) : "—"}</span>
        <span class="row" style="gap:4px;flex-wrap:nowrap;justify-content:flex-end">
          ${d.lien ? `<a class="btn ghost small icon" href="${esc(d.lien)}" target="_blank" rel="noopener" title="Ouvrir le lien">↗</a>` : ""}
          ${d.fichier ? `<button class="btn ghost small icon" data-act="dl-ouvrir-fichier" data-id="${d.id}" title="Ouvrir ${esc(d.fichier.nom)}">📎</button>` : ""}
          ${d.auto ? `<button class="btn ghost small icon" data-act="dl-imprimer-auto" data-k="${d.auto}" data-id="${d.id}" title="Imprimer / PDF">🖨️</button>` : ""}
        </span></div>`;
    };
    const parCat = Object.keys(CATS_DOC).map(c => ({ c, L: L.filter(d => d.cat === c) })).filter(x => x.L.length);
    return `
      <div class="toolbar"><h2 style="margin:0">📚 Livrables & documentation</h2><span class="spacer"></span><button class="btn small" data-act="dl-nouveau">＋ Livrable / document</button></div>
      <div class="hf-tiles">
        <div><span>📚 Documents</span><b>${tous.length}</b><small>dont ${docsAuto(p).length} produit(s) par l'outil</small></div>
        <div><span>✅ Validés ou diffusés</span><b>${manuels.length ? Math.round(manuels.filter(d => ["valide", "diffuse"].includes(d.statut)).length / manuels.length * 100) : 0} %</b><small>des livrables suivis</small></div>
        <div><span>✍️ En cours</span><b>${manuels.filter(d => ["redaction", "relecture"].includes(d.statut)).length}</b><small>${manuels.filter(d => d.statut === "afaire").length} à produire</small></div>
        <div class="${retard.length ? "danger" : ""}"><span>⏰ En retard</span><b>${retard.length}</b><small>échéance dépassée</small></div>
        ${prochain ? `<div><span>◆ Pour « ${esc(tronque(prochain.nom, 22))} »</span><b>${pourJalon.filter(d => ["valide", "diffuse"].includes(d.statut)).length} / ${pourJalon.length}</b><small>livrable(s) prêt(s) · ${fmtJM(prochain.date)}</small></div>` : ""}
      </div>
      <div class="chips"><button class="chip ${ui.docFiltre === "tous" ? "on" : ""}" data-act="dl-filtre" data-id="tous">Tous</button>${Object.entries(CATS_DOC).filter(([c]) => tous.some(d => d.cat === c)).map(([c, n]) => `<button class="chip ${ui.docFiltre === c ? "on" : ""}" data-act="dl-filtre" data-id="${c}">${n} <span class="n">${tous.filter(d => d.cat === c).length}</span></button>`).join("")}</div>
      ${parCat.length ? parCat.map(({ c, L }) => `<section class="panel" style="margin-bottom:12px"><h3>${CATS_DOC[c]} <span class="pill soft">${L.length}</span></h3>${L.sort((a, b) => (a.echeance || "9").localeCompare(b.echeance || "9")).map(ligne).join("")}</section>`).join("")
        : `<div class="empty"><span class="big">📚</span>Aucun document. Ajoute la documentation, le manuel utilisateur, les tutos, le how-to support, le contrat, le NDA… Les comptes rendus de réunion et le CR de RETEX apparaissent ici automatiquement.</div>`}`;
  }
  function ouvrirLivrable(id) {
    const p = proj(); const nouveau = !id;
    const d = id ? livrablesDe(p).find(x => x.id === id) : { id: uid(), titre: "", cat: "doc", statut: "afaire", responsable: "", valideur: "", echeance: "", version: "", lien: "", jalonId: "", notes: "", fichier: null };
    const jalons = p.planning?.jalons || [];
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">📚 ${nouveau ? "Nouveau livrable / document" : esc(d.titre)}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="field"><label>Titre *</label><input type="text" id="doTitre" value="${esc(d.titre)}" placeholder="Ex : Manuel utilisateur V1, NDA prestataire…"></div>
        <div class="three">
          <div class="field"><label>Catégorie</label><select id="doCat">${Object.entries(CATS_DOC).filter(([c]) => !["crreu", "crcopil"].includes(c) || d.cat === c).map(([c, n]) => `<option value="${c}" ${c === d.cat ? "selected" : ""}>${n}</option>`).join("")}</select></div>
          <div class="field"><label>Statut</label><select id="doSt">${Object.entries(STATUTS_DOC).map(([k, [l]]) => `<option value="${k}" ${k === d.statut ? "selected" : ""}>${l}</option>`).join("")}</select></div>
          <div class="field"><label>Version</label><input type="text" id="doVer" value="${esc(d.version)}" placeholder="1.0"></div>
        </div>
        <div class="three">
          <div class="field"><label>Responsable</label><input type="text" id="doResp" list="dlPersonnes" value="${esc(d.responsable)}"></div>
          <div class="field"><label>Valideur</label><input type="text" id="doVal" list="dlPersonnes" value="${esc(d.valideur)}"></div>
          <div class="field"><label>Échéance</label><input type="date" id="doEch" value="${esc(d.echeance)}"></div>
        </div>
        ${jalons.length ? `<div class="field"><label>Attendu pour le jalon</label><select id="doJal"><option value="">—</option>${jalons.map(j => `<option value="${j.id}" ${j.id === d.jalonId ? "selected" : ""}>◆ ${esc(j.nom)}${j.date ? " · " + fmtJM(j.date) : ""}</option>`).join("")}</select></div>` : ""}
        <div class="field"><label>Lien (SharePoint, Confluence, Teams, ClickUp…)</label><input type="text" id="doLien" value="${esc(d.lien)}" placeholder="https://…"></div>
        ${fichier.dir ? `<div class="field"><label>Fichier joint</label><div class="row">${d.fichier ? `<span>📎 ${esc(d.fichier.nom)}</span><button class="btn ghost small" id="doOuvrir">Ouvrir</button>` : `<span class="muted">Aucun</span>`}<button class="btn ghost small" id="doJoindre">${d.fichier ? "Remplacer" : "📎 Joindre un fichier"}</button></div>
          <div class="aide">Le fichier est copié dans ton dossier de données, sous-dossier <code>documents/</code>.</div></div>` : ""}
        <div class="field"><label>Notes</label><textarea id="doNotes" data-capt="${d.id}">${esc(d.notes)}</textarea>${zoneCaptures(d)}</div>
      </div>
      <div class="modal-foot">${nouveau ? "<span></span>" : `<button class="btn danger" id="doDel">🗑️ Supprimer</button>`}<div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="doOk">Enregistrer</button></div></div>`);
    const lire = () => Object.assign(d, { titre: $("#doTitre").value.trim(), cat: $("#doCat").value, statut: $("#doSt").value, version: $("#doVer").value.trim(), responsable: $("#doResp").value.trim(), valideur: $("#doVal").value.trim(), echeance: $("#doEch").value, jalonId: $("#doJal")?.value || "", lien: $("#doLien").value.trim(), notes: $("#doNotes").value, maj: today() });
    $("#doOk").onclick = () => { lire(); if (!d.titre) { $("#doTitre").focus(); toast("✋ Donne un titre"); return; } if (nouveau) livrablesDe(p).push(d); save(); closeModal(); toast("📚 Document enregistré"); };
    $("#doDel")?.addEventListener("click", () => { if (!confirm(`Supprimer « ${d.titre} » de la liste ? (le fichier joint reste dans le dossier)`)) return; p.livrables = livrablesDe(p).filter(x => x.id !== d.id); save(); closeModal(); });
    $("#doOuvrir")?.addEventListener("click", () => ouvrirFichierJoint(d));
    $("#doJoindre")?.addEventListener("click", async () => {
      lire(); if (!d.titre) { toast("✋ Donne d'abord un titre"); return; }
      try {
        const [f] = await choisirFichiers(); if (!f) return;
        const docs = await (await fichier.dir.getDirectoryHandle("documents", { create: true })).getDirectoryHandle(nomFichierProjet(p), { create: true });
        const nom = f.name.replace(/[\\/:*?"<>|]+/g, "-");
        const w = await (await docs.getFileHandle(nom, { create: true })).createWritable(); await w.write(f); await w.close();
        d.fichier = { nom, taille: f.size };
        if (nouveau && !livrablesDe(p).includes(d)) livrablesDe(p).push(d);
        save(); toast(`📎 « ${nom} » copié dans le dossier documents`); ouvrirLivrable(d.id);
      } catch (e) { if (e.name !== "AbortError") toast("❌ Copie du fichier impossible"); }
    });
  }
  async function ouvrirFichierJoint(d) {
    try {
      const docs = await (await fichier.dir.getDirectoryHandle("documents")).getDirectoryHandle(nomFichierProjet(proj()));
      if (fichier.dir.serveur) { window.open(`/api/fichier?chemin=${encodeURIComponent(`documents/${nomFichierProjet(proj())}/${d.fichier.nom}`)}`, "_blank"); return; }
      const f = await (await docs.getFileHandle(d.fichier.nom)).getFile();
      window.open(URL.createObjectURL(f), "_blank");
    } catch (e) { toast("❌ Fichier introuvable dans le dossier documents"); }
  }

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ RETEX (retour d'expérience)
  // ═══════════════════════════════════════════════════════════════
  const CATS_RETEX = ["Planning", "Budget", "Périmètre / besoin", "Technique", "Qualité / recette", "Organisation & équipe", "Communication", "Fournisseurs", "Outils", "Autre"];
  const retexDe = p => (p.retex = p.retex || []);
  const sprintsDe = p => p.planning?.sprints || [];
  function libSprint(p, id) {
    if (!id || id === "aucun") return "Hors sprint";
    const s = sprintsDe(p).find(x => x.id === id); return s ? `Sprint ${s.num}` : "Sprint supprimé";
  }
  const optionsSprint = (p, sel) => `<option value="">— Hors sprint</option>${sprintsDe(p).map(s => `<option value="${s.id}" ${s.id === sel ? "selected" : ""}>Sprint ${s.num} · ${fmtJM(s.debut)} → ${fmtJM(s.fin)}</option>`).join("")}`;
  // sprint proposé à la saisie : celui filtré, sinon le sprint en cours, sinon le dernier sprint commencé
  const sprintParDefaut = p => ui.retexSprint !== "tous" && ui.retexSprint !== "aucun" ? ui.retexSprint : (sprintEnCours(p.planning)?.id || sprintsDe(p).filter(s => s.debut <= today()).pop()?.id || "");
  Object.assign(ui, { retexSprint: "tous" });
  function carteRetex(x, p, autreProjet) {
    return `<div class="rx-card ${x.nature}" ${autreProjet ? "" : `data-act="rx-edit" data-id="${x.id}"`}>
      <div class="row" style="gap:6px"><span class="pill soft">${esc(x.categorie)}</span>${x.sprintId ? `<span class="pill soft">🏃 ${esc(libSprint(p, x.sprintId))}</span>` : ""}${x.phase ? `<span class="muted" style="font-size:.76rem">${esc(x.phase)}</span>` : ""}${autreProjet ? `<span class="muted" style="font-size:.76rem">${esc(p.emoji)} ${esc(p.nom)}</span>` : ""}<span class="spacer"></span>${x.actionId ? `<span class="pill soft" title="Action créée">✅ action</span>` : ""}</div>
      <div class="rx-constat">${esc(x.constat)}</div>
      ${x.cause ? `<div class="muted" style="font-size:.82rem">Cause : ${esc(x.cause)}</div>` : ""}
      ${x.recommandation ? `<div class="rx-reco">💡 ${esc(x.recommandation)}</div>` : ""}</div>`;
  }
  function vueRetex() {
    const p = proj(); const R = retexDe(p);
    if (ui.retexVue === "biblio") return vueBiblioRetex();
    const f = x => (ui.retexCat === "toutes" || x.categorie === ui.retexCat) && (ui.retexSprint === "tous" || (ui.retexSprint === "aucun" ? !x.sprintId : x.sprintId === ui.retexSprint));
    const aSprints = sprintsDe(p).length; const defS = sprintParDefaut(p);
    const col = (nature, titre, aide) => `<section class="rx-col ${nature}"><h3>${titre} <span class="pill soft">${R.filter(x => x.nature === nature && f(x)).length}</span></h3>
      <div class="rx-ajout cp-tools"><textarea class="inp" rows="2" id="rxNouv-${nature}" placeholder="${aide}"></textarea>
        <div class="row" style="flex-wrap:nowrap"><select class="inp" id="rxCat-${nature}" style="flex:1">${CATS_RETEX.map(c => `<option>${c}</option>`).join("")}</select>${aSprints ? `<select class="inp" id="rxSpr-${nature}" style="flex:1" title="Sprint concerné">${optionsSprint(p, defS)}</select>` : ""}<button class="btn small" data-act="rx-ajout" data-id="${nature}">＋</button></div></div>
      ${R.filter(x => x.nature === nature && f(x)).map(x => carteRetex(x, p)).join("") || `<p class="muted" style="font-size:.86rem">—</p>`}</section>`;
    return `
      <div class="toolbar cp-tools"><h2 style="margin:0">🎓 Retex / rétrospective</h2>

        <span class="spacer"></span><button class="btn ghost small" data-act="rx-csv">📊 CSV</button><button class="btn ghost small" data-act="rx-imprimer">🖨️ Compte rendu</button><button class="btn small" data-act="capture">⛶ Capture</button></div>
      <button class="btn ghost small cp-exit" data-act="quit-capture">✕ Quitter le mode capture (Échap)</button>
      ${aSprints ? `<div class="row cp-tools" style="margin-bottom:10px"><label class="row" style="gap:8px;font-weight:600;font-size:.9rem">🏃 Sprint
        <select class="inp" id="rxFiltreSprint" style="width:auto"><option value="tous" ${ui.retexSprint === "tous" ? "selected" : ""}>Tous les sprints (${R.length})</option>${sprintsDe(p).map(s => `<option value="${s.id}" ${ui.retexSprint === s.id ? "selected" : ""}>Sprint ${s.num} · ${fmtJM(s.debut)} → ${fmtJM(s.fin)} (${R.filter(x => x.sprintId === s.id).length})</option>`).join("")}<option value="aucun" ${ui.retexSprint === "aucun" ? "selected" : ""}>Hors sprint (${R.filter(x => !x.sprintId).length})</option></select></label>
        <span class="muted" style="font-size:.84rem">Choisis un sprint pour mener sa rétrospective ; « Tous les sprints » pour le retex du projet.</span></div>` : ""}
      <div class="chips cp-tools"><button class="chip ${ui.retexCat === "toutes" ? "on" : ""}" data-act="rx-cat" data-id="toutes">Toutes</button>${CATS_RETEX.filter(c => R.some(x => x.categorie === c)).map(c => `<button class="chip ${ui.retexCat === c ? "on" : ""}" data-act="rx-cat" data-id="${esc(c)}">${esc(c)}</button>`).join("")}</div>
      <div class="copil hslide" id="retexPage">
        <div class="cp-head"><div class="project-emoji" style="width:44px;height:44px;font-size:1.5rem" data-mono="${esc(monoProjet(p))}">${esc(p.emoji)}</div><div><div class="cp-proj">${esc(p.nom)} — Retex / rétrospective${ui.retexSprint !== "tous" ? ` · ${esc(libSprint(p, ui.retexSprint))}` : ""}</div><div class="muted">${R.filter(f).length} enseignement(s) · ${fmtDate(today())}</div></div></div>
        <div class="rx-board">${col("positif", "✅ Ce qui a bien marché", "Ex : le copil mensuel a fluidifié les arbitrages")}${col("ameliorer", "⚠️ À améliorer", "Ex : recette démarrée trop tard, testeurs indisponibles")}</div>
      </div>
      <p class="muted cp-tools" style="font-size:.82rem;margin-top:10px">Clique sur une carte pour ajouter la cause, la recommandation, ou créer une action. Les enseignements « partagés » apparaissent dans la bibliothèque, consultable depuis tous tes projets.</p>`;
  }
  function vueBiblioRetex() {
    const q = normTxt(ui.retexQ);
    const tous = S.projets.flatMap(p => retexDe(p).filter(x => x.partage !== false).map(x => ({ x, p })))
      .filter(({ x, p }) => !q || normTxt([x.constat, x.cause, x.recommandation, x.categorie, p.nom].join(" ")).includes(q))
      .filter(({ x }) => ui.retexCat === "toutes" || x.categorie === ui.retexCat);
    return `
      <div class="toolbar"><h2 style="margin:0">🎓 Retex / rétrospective</h2>

        <input class="search" id="rxRecherche" type="search" placeholder="🔎 Rechercher (recette, fournisseur…)" value="${esc(ui.retexQ)}" style="max-width:300px"></div>
      <div class="chips"><button class="chip ${ui.retexCat === "toutes" ? "on" : ""}" data-act="rx-cat" data-id="toutes">Toutes</button>${CATS_RETEX.map(c => `<button class="chip ${ui.retexCat === c ? "on" : ""}" data-act="rx-cat" data-id="${esc(c)}">${esc(c)}</button>`).join("")}</div>
      ${tous.length ? `<div class="rx-biblio">${tous.map(({ x, p }) => carteRetex(x, p, true)).join("")}</div>` : `<div class="empty"><span class="big">📚</span>Aucun enseignement partagé${q ? " pour cette recherche" : ""}.</div>`}`;
  }
  function ouvrirRetex(id) {
    const p = proj(); const x = retexDe(p).find(y => y.id === id); if (!x) return;
    const phases = (p.planning?.phases || []).map(ph => ph.nom);
    openModal(`
      <div class="modal-head" style="--c:${x.nature === "positif" ? "#2e7d5b" : "#d9822b"}"><div class="row"><h2 style="margin:0">${x.nature === "positif" ? "✅ Ce qui a bien marché" : "⚠️ À améliorer"}</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <div class="field"><label>Constat *</label><textarea id="rxConstat" data-capt="${x.id}">${esc(x.constat)}</textarea></div>
        <div class="two"><div class="field"><label>Catégorie</label><select id="rxCatE">${CATS_RETEX.map(c => `<option ${c === x.categorie ? "selected" : ""}>${c}</option>`).join("")}</select></div>
          <div class="field"><label>Phase / moment</label><input type="text" id="rxPhase" list="rxPhases" value="${esc(x.phase || "")}"><datalist id="rxPhases">${phases.map(n => `<option value="${esc(n)}">`).join("")}</datalist></div></div>
        ${sprintsDe(p).length ? `<div class="field"><label>🏃 Sprint</label><select id="rxSprE">${optionsSprint(p, x.sprintId)}</select></div>` : ""}
        <div class="field"><label>Cause</label><textarea id="rxCause" rows="2" data-capt="${x.id}">${esc(x.cause || "")}</textarea></div>
        <div class="field"><label>💡 Recommandation pour les prochains projets</label><textarea id="rxReco" rows="2" data-capt="${x.id}">${esc(x.recommandation || "")}</textarea></div>
        <div class="field"><label>📷 Captures d'écran</label>${zoneCaptures(x)}</div>
        <label class="row" style="cursor:pointer"><input type="checkbox" id="rxPartage" ${x.partage !== false ? "checked" : ""}> Partager dans la bibliothèque tous projets</label>
        ${x.actionId ? `<div class="muted">✅ Une action a été créée dans le registre.</div>` : `<div class="row"><button class="btn ghost small" id="rxAction">✅ Créer une action à partir de cet enseignement</button></div>`}
      </div>
      <div class="modal-foot"><button class="btn danger" id="rxDel">🗑️ Supprimer</button><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="rxOk">Enregistrer</button></div></div>`);
    const lire = () => Object.assign(x, { constat: $("#rxConstat").value.trim(), categorie: $("#rxCatE").value, phase: $("#rxPhase").value.trim(), sprintId: $("#rxSprE") ? $("#rxSprE").value : (x.sprintId || ""), cause: $("#rxCause").value.trim(), recommandation: $("#rxReco").value.trim(), partage: $("#rxPartage").checked });
    $("#rxOk").onclick = () => { lire(); if (!x.constat) { toast("✋ Décris le constat"); return; } save(); closeModal(); };
    $("#rxDel").onclick = () => { if (!confirm("Supprimer cet enseignement ?")) return; p.retex = retexDe(p).filter(y => y.id !== x.id); save(); closeModal(); };
    $("#rxAction")?.addEventListener("click", () => { lire(); const a = ajouterAction(p, { texte: x.recommandation || x.constat, source: "libre" }); a.notes = "Issue du RETEX : " + x.constat; x.actionId = a.id; save(); closeModal(); toast("✅ Action ajoutée au registre"); });
  }
  function htmlCRRetex(p) {
    const R = retexDe(p).filter(x => ui.retexSprint === "tous" || (ui.retexSprint === "aucun" ? !x.sprintId : x.sprintId === ui.retexSprint));
    const bloc = nature => CATS_RETEX.map(c => ({ c, L: R.filter(x => x.nature === nature && x.categorie === c) })).filter(g => g.L.length)
      .map(g => `<h3 style="margin:12px 0 4px">${esc(g.c)}</h3><ul>${g.L.map(x => `<li><b>${esc(x.constat)}</b>${x.sprintId && ui.retexSprint === "tous" ? ` <span class="muted">(${esc(libSprint(p, x.sprintId))})</span>` : ""}${x.cause ? `<br><span class="muted">Cause : ${esc(x.cause)}</span>` : ""}${x.recommandation ? `<br>💡 ${esc(x.recommandation)}` : ""}</li>`).join("")}</ul>`).join("") || "<p class='muted'>—</p>";
    const recos = R.filter(x => x.recommandation);
    return `<div class="copil"><div class="cp-head"><div><div class="cp-proj">${esc(p.emoji)} ${esc(p.nom)} — Compte rendu de Retex / rétrospective${ui.retexSprint !== "tous" ? ` · ${esc(libSprint(p, ui.retexSprint))}` : ""}</div><div class="muted">${fmtDate(today())} · ${R.length} enseignement(s)</div></div></div>
      <h2>✅ Ce qui a bien marché</h2>${bloc("positif")}<h2 style="margin-top:20px">⚠️ À améliorer</h2>${bloc("ameliorer")}
      ${recos.length ? `<h2 style="margin-top:20px">💡 Recommandations</h2><ol>${recos.map(x => `<li>${esc(x.recommandation)}</li>`).join("")}</ol>` : ""}</div>`;
  }

  // ─── Événements des trois briques
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    const { act, id, k } = el.dataset; const p = proj();
    if (!/^(ck-|fl-|dl-|rx-|lv-|tpl-|mo-)/.test(act) || !p) return;
    const L = ui.flashSemaine || lundiDe(today());
    switch (act) {
      case "ck-vue": ui.vueCk = id; break;
      case "fl-meteo": { const F = flashDe(p, L); F.meteo[el.dataset.axe] = F.meteo[el.dataset.axe] === id ? null : id; save(); break; }
      case "fl-rappel": p.flashRappel = el.checked; save(); break;
      case "fl-envoye": { const F = flashDe(p, L); F.envoyeLe = F.envoyeLe ? "" : today(); save(); toast(F.envoyeLe ? "✅ Flash report marqué comme envoyé" : "Flash report repassé en non envoyé"); break; }
      case "fl-copier": (navigator.clipboard?.writeText(flashTexte(p, L)) || Promise.reject()).then(() => toast("📋 Flash report copié")).catch(() => toast("Copie impossible")); return;
      case "fl-mail": {
        const txt = flashTexte(p, L); navigator.clipboard?.writeText(txt).catch(() => {});
        const dest = p.interlocuteurs.filter(i => i.copil).map(i => personne(i.personneId)?.email).filter(Boolean).join(";");
        window.location.href = `mailto:${dest}?subject=${encodeURIComponent(`[${p.code || p.nom}] Flash report — semaine du ${fmtDate(L)}`)}&body=${encodeURIComponent(txt.length <= 1600 ? txt : "(Le flash report est dans ton presse-papiers : colle-le ici)")}`;
        toast("✉️ Messagerie ouverte : relis puis envoie"); return;
      }
      case "fl-imprimer": imprimerHTML(`Flash report ${p.nom} ${L}`, blocFlash(p, L)); return;
      case "dl-nouveau": ouvrirLivrable(null); return;
      case "lv-vue": ui.livVue = id; break;
      case "tpl-phase": ui.tplPhase = id; break;
      case "mo-ajout": editerModele(null); return;
      case "mo-balises": ouvrirAideBalises(p); return;
      case "mo-copier": (navigator.clipboard?.writeText(id) || Promise.reject()).then(() => toast(`📋 ${id} copiée : collez-la dans votre modèle`)).catch(() => toast("Copie impossible")); return;
      case "mo-edit": editerModele(id); return;
      case "mo-ouvrir": case "mo-livrable": case "mo-rempli": {
        const m = modelesDe().find(x => x.id === id); if (!m) return;
        if (act === "mo-ouvrir") ouvrirModele(m);
        else if (act === "mo-rempli") { (async () => { try { const f = await fichierModele(m); const r = await remplirFichier(p, f); const ext = extDe(f.name);
          if (!m.balises) { m.balises = await balisesDuFichier(f); save(); render(); }
          telecharger(nomPropre(`${m.nom} - ${p.code || p.nom}`) + (ext ? "." + ext : ""), r, r.type || "application/octet-stream"); toast("⬇️ Copie remplie téléchargée"); } catch (e) { console.error(e); toast("❌ Remplissage impossible"); } })(); }
        else livrableDepuisModele(p, m);
        return;
      }
      case "tpl-modifier": { const tp = TEMPLATES.find(x => x.id === id); if (tp) editerTemplate(p, tp); return; }
      case "tpl-apercu": case "tpl-word": case "tpl-pdf": case "tpl-livrable": {
        const tp = TEMPLATES.find(x => x.id === id); if (!tp) return;
        if (act === "tpl-apercu") apercuTemplate(p, tp);
        else if (act === "tpl-word") telechargerTemplate(p, tp);
        else if (act === "tpl-pdf") imprimerTemplate(p, tp);
        else { closeModal(); livrableDepuisTemplate(p, tp); }
        return;
      }
      case "dl-edit": ouvrirLivrable(id); return;
      case "dl-filtre": ui.docFiltre = id; break;
      case "dl-ouvrir-fichier": { const d = livrablesDe(p).find(x => x.id === id); if (d) ouvrirFichierJoint(d); return; }
      case "dl-auto": if (k === "cr") { ui.crSel = id; allerA("projet", "cr"); ui.crSel = id; render(); } else allerA("projet", "retex"); return;
      case "dl-imprimer-auto": if (k === "cr") imprimerCR(p, p.planning.reunions.find(r => r.id === id)); else imprimerHTML(`RETEX ${p.nom}`, htmlCRRetex(p)); return;
      case "rx-vue": ui.retexVue = id; break;
      case "rx-cat": ui.retexCat = id; break;
      case "rx-ajout": {
        const v = $(`#rxNouv-${id}`).value.trim(); if (!v) { $(`#rxNouv-${id}`).focus(); return; }
        retexDe(p).push({ id: uid(), date: today(), nature: id, categorie: $(`#rxCat-${id}`).value, sprintId: $(`#rxSpr-${id}`)?.value || "", constat: v, cause: "", recommandation: "", phase: "", partage: true }); save(); break;
      }
      case "rx-edit": ouvrirRetex(id); return;
      case "rx-imprimer": imprimerHTML(`RETEX ${p.nom}`, htmlCRRetex(p)); return;
      case "rx-csv": {
        const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
        const rows = retexDe(p).map(x => [x.date, x.nature === "positif" ? "Bien marché" : "À améliorer", x.categorie, x.sprintId ? libSprint(p, x.sprintId) : "", x.phase, x.constat, x.cause, x.recommandation]);
        telecharger(`retex-${(p.code || p.nom).replace(/[^\w-]+/g, "_")}.csv`, "﻿" + [["Date", "Nature", "Catégorie", "Sprint", "Phase", "Constat", "Cause", "Recommandation"].map(q).join(";"), ...rows.map(r => r.map(q).join(";"))].join("\n"), "text/csv;charset=utf-8");
        return;
      }
      default: return;
    }
    render();
  });
  document.addEventListener("change", e => {
    if (e.target.id === "flSemaine") { ui.flashSemaine = e.target.value; render(); }
    if (e.target.id === "rxFiltreSprint") { ui.retexSprint = e.target.value; render(); }
  });
  document.addEventListener("input", e => {
    const k = e.target.dataset?.fl;
    if (k) { const p = proj(); flashDe(p, ui.flashSemaine || lundiDe(today()))[k] = e.target.value; save(); }
    if (e.target.id === "rxRecherche") { ui.retexQ = e.target.value; const pos = e.target.selectionStart; render(); const el = $("#rxRecherche"); el.focus(); el.setSelectionRange(pos, pos); }
  });
  document.addEventListener("change", e => { if (e.target.dataset?.fl) render(); });

  // ═══════════════ Captures d'écran : coller (⌘ V) ou glisser une image dans un champ texte
  // Les images sont enregistrées dans le dossier de données : documents/captures/<fichier>
  const capObjets = new Map();   // id de l'objet porteur (point de CR, décision, action…) -> objet
  const capURLs = new Map();     // nom du fichier -> URL affichable
  const capDe = o => (o.captures = o.captures || []);
  function zoneCaptures(o) {
    if (!o.id) o.id = uid();
    capObjets.set(o.id, o);
    const C = o.captures || [];
    return `<div class="cap-zone" data-capz="${o.id}" data-capt="${o.id}">${C.map(c => `<figure class="cap-vig"><img data-capimg="${esc(c.fichier)}" alt="${esc(c.nom || "Capture")}" title="Agrandir" data-act="cap-voir" data-id="${o.id}" data-c="${c.id}"><button type="button" class="cap-x" data-act="cap-suppr" data-id="${o.id}" data-c="${c.id}" title="Retirer cette capture">✕</button></figure>`).join("")}
      <button type="button" class="cap-add" data-act="cap-ajout" data-id="${o.id}" title="Ajouter une capture d'écran ou une image">📷${C.length ? "" : " Capture"}</button>${C.length ? "" : `<span class="cap-aide">ou colle-la (⌘ V) dans le champ texte</span>`}</div>`;
  }
  const majZoneCaptures = id => { const o = capObjets.get(id); if (o) $$(`[data-capz="${id}"]`).forEach(z => { z.outerHTML = zoneCaptures(o); }); };
  async function dossierCaptures(creer) {
    return (await fichier.dir.getDirectoryHandle("documents", { create: creer })).getDirectoryHandle("captures", { create: creer });
  }
  async function compresserImage(b) {
    try {
      const bmp = await createImageBitmap(b); const k = Math.min(1, 2000 / bmp.width);
      const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      const out = await new Promise(r => c.toBlob(r, "image/webp", 0.9));
      return out && out.size < b.size ? out : b;
    } catch (e) { return b; }
  }
  async function urlCapture(nom) {
    if (capURLs.has(nom)) return capURLs.get(nom);
    const f = await (await (await dossierCaptures(false)).getFileHandle(nom)).getFile();
    const u = URL.createObjectURL(f); capURLs.set(nom, u); return u;
  }
  async function ajouterCaptures(id, liste) {
    const o = capObjets.get(id); const imgs = [...liste].filter(estImage);
    if (!o || !imgs.length) return;
    if (!fichier.dir) { toast("📁 Les captures s'enregistrent dans ton dossier de données : connecte un dossier dans ⚙️ Réglages"); return; }
    try {
      const dir = await dossierCaptures(true);
      for (const f of imgs) {
        const b = await compresserImage(f);
        const nom = `${today()}_${uid()}.${(b.type.split("/")[1] || "png").replace("jpeg", "jpg")}`;
        const w = await (await dir.getFileHandle(nom, { create: true })).createWritable(); await w.write(b); await w.close();
        capURLs.set(nom, URL.createObjectURL(b));
        capDe(o).push({ id: uid(), fichier: nom, nom: f.name && !/^image\.\w+$/.test(f.name) ? f.name : "Capture d'écran", date: today() });
      }
      save(); majZoneCaptures(id); toast(imgs.length > 1 ? `📷 ${imgs.length} captures ajoutées` : "📷 Capture ajoutée");
    } catch (e) { console.error(e); toast("❌ Impossible d'enregistrer la capture dans le dossier"); }
  }
  // affiche les vignettes dès qu'elles apparaissent à l'écran (vues, fenêtres, compte rendu)
  function chargerVignettes() {
    $$("img[data-capimg]:not([data-ok])").forEach(img => {
      img.dataset.ok = "1";
      if (!fichier.dir && !capURLs.has(img.dataset.capimg)) { img.classList.add("cap-ko"); img.alt = window.I18N?.translateText("Image introuvable") ?? "Image introuvable"; return; }
      urlCapture(img.dataset.capimg).then(u => { img.src = u; }).catch(() => { img.classList.add("cap-ko"); img.alt = window.I18N?.translateText("Image introuvable dans le dossier") ?? "Image introuvable dans le dossier"; img.title = window.I18N?.translateText("Image introuvable dans documents/captures") ?? "Image introuvable dans documents/captures"; });
    });
  }
  new MutationObserver(chargerVignettes).observe(document.body, { childList: true, subtree: true });
  function voirCapture(src, nom) {
    const lb = document.createElement("div"); lb.className = "cap-lb";
    lb.innerHTML = `<figure><img src="${src}" alt=""><figcaption>${esc(nom || "")} <span class="muted">· clic ou Échap pour fermer</span></figcaption></figure>`;
    const fermer = () => { lb.remove(); document.removeEventListener("keydown", esc_); };
    const esc_ = e => { if (e.key === "Escape") { e.stopPropagation(); fermer(); } };
    lb.onclick = fermer; document.addEventListener("keydown", esc_, true); document.body.appendChild(lb);
  }
  // images du presse-papiers : capture d'écran (⌘ Ctrl Maj 4), image copiée, ou fichier copié dans le Finder
  const estImage = f => f && (f.type?.startsWith("image/") || /\.(png|jpe?g|gif|webp|heic|bmp)$/i.test(f.name || ""));
  const imagesPressePapiers = cd => {
    const fs = [...(cd?.files || [])];
    [...(cd?.items || [])].forEach(it => { if (it.kind === "file") { const f = it.getAsFile(); if (f && !fs.some(x => x.size === f.size && x.type === f.type)) fs.push(f); } });
    return fs.filter(estImage);
  };
  document.addEventListener("paste", e => {
    let t = e.target.closest?.("[data-capt]");
    // collé hors d'un champ : s'il n'y a qu'une zone de captures dans la fenêtre ouverte, on l'utilise
    if (!t) { const m = $("#modalBack")?.hidden === false ? $$("#modal .cap-zone") : []; if (m.length === 1) t = m[0]; }
    if (!t) return;
    const fs = imagesPressePapiers(e.clipboardData);
    if (!fs.length) { if ((e.clipboardData?.files || []).length) toast("✋ Seules les images peuvent être collées comme capture"); return; }
    e.preventDefault(); ajouterCaptures(t.dataset.capt, fs);
  }, true);
  document.addEventListener("dragover", e => {
    const t = e.target.closest?.("[data-capt]"); if (!t || ![...(e.dataTransfer?.types || [])].includes("Files")) return;
    e.preventDefault(); t.classList.add("cap-survol");
  });
  document.addEventListener("dragleave", e => e.target.closest?.("[data-capt]")?.classList.remove("cap-survol"));
  document.addEventListener("drop", e => {
    const t = e.target.closest?.("[data-capt]"); if (!t || !e.dataTransfer?.files?.length) return;
    e.preventDefault(); t.classList.remove("cap-survol"); ajouterCaptures(t.dataset.capt, e.dataTransfer.files);
  });
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !el.dataset.act.startsWith("cap-")) return;
    e.stopPropagation();
    const id = el.dataset.id; const o = capObjets.get(id); if (!o) return;
    if (el.dataset.act === "cap-ajout") {
      const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.multiple = true;
      inp.onchange = () => ajouterCaptures(id, inp.files); inp.click(); return;
    }
    const c = capDe(o).find(x => x.id === el.dataset.c); if (!c) return;
    if (el.dataset.act === "cap-voir") { if (el.src) voirCapture(el.src, c.nom); return; }
    if (el.dataset.act === "cap-suppr") {
      if (!confirm("Retirer cette capture d'écran ? L'image sera supprimée du dossier documents/captures.")) return;
      o.captures = capDe(o).filter(x => x !== c);
      if (fichier.dir) dossierCaptures(false).then(d => d.removeEntry(c.fichier)).catch(() => {});
      save(); majZoneCaptures(id); toast("🗑️ Capture retirée");
    }
  }, true);

  // ═══════════════ Liens web cliquables, dans tous les textes affichés et sous les champs de saisie
  const RX_URL = /\b((?:https?:\/\/|www\.)[^\s<>"'«»]*[^\s<>"'«».,;:!?)\]}])/gi;
  const hrefDe = u => /^www\./i.test(u) ? "https://" + u : u;
  const libLien = u => { const t = u.replace(/^https?:\/\//i, "").replace(/\/$/, ""); return t.length > 48 ? t.slice(0, 45) + "…" : t; };
  const aLien = u => `<a class="lien-auto" href="${esc(hrefDe(u))}" target="_blank" rel="noopener noreferrer" title="${esc(u)}">${esc(libLien(u))}</a>`;
  // texte déjà échappé → liens (pour les fenêtres d'impression)
  const lienifier = h => h.replace(RX_URL, u => { const brut = u.replace(/&amp;/g, "&"); return `<a href="${esc(hrefDe(brut))}">${u}</a>`; });
  const EXCLUS = "a, textarea, input, select, option, script, style, svg, button, [contenteditable]";
  function lienifierNoeud(racine) {
    if (racine.nodeType === 3) { if (racine.parentElement && !racine.parentElement.closest(EXCLUS)) remplacerTexte(racine); return; }
    if (racine.nodeType !== 1 || racine.closest(EXCLUS)) return;
    const tw = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, { acceptNode: n => /https?:\/\/|www\./i.test(n.data) && !n.parentElement.closest(EXCLUS) ? 1 : 3 });
    const L = []; while (tw.nextNode()) L.push(tw.currentNode);
    L.forEach(remplacerTexte);
  }
  function remplacerTexte(n) {
    const t = n.data; RX_URL.lastIndex = 0; if (!RX_URL.test(t)) return; RX_URL.lastIndex = 0;
    const f = document.createDocumentFragment(); let i = 0, m;
    while ((m = RX_URL.exec(t))) {
      if (m.index > i) f.append(t.slice(i, m.index));
      const a = document.createElement("a"); a.className = "lien-auto"; a.href = hrefDe(m[1]); a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = m[1];
      f.append(a); i = m.index + m[1].length;
    }
    if (i < t.length) f.append(t.slice(i));
    n.replaceWith(f);
  }
  // sous un champ en cours de saisie : la liste de ses liens, cliquables
  const barresLiens = new WeakMap();
  const champAvecLiens = el => el.matches?.("textarea, .field input[type=text], .field input[type=url], .field input:not([type])") && !el.closest(".cap-lb");
  function majLiensChamp(el) {
    if (!champAvecLiens(el)) return;
    const urls = [...new Set(el.value.match(RX_URL) || [])];
    let b = barresLiens.get(el);
    if (!urls.length) { if (b) { b.remove(); barresLiens.delete(el); } return; }
    if (!b || !b.isConnected) { b = document.createElement("div"); b.className = "liens-champ"; el.after(b); barresLiens.set(el, b); }
    b.innerHTML = `<span>🔗</span>${urls.map(aLien).join("")}`;
  }
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
    lienifierNoeud(n);
    if (n.nodeType === 1) [n, ...n.querySelectorAll("textarea, input")].forEach(majLiensChamp);
  }))).observe(document.body, { childList: true, subtree: true });
  lienifierNoeud(document.body); $$("textarea, input").forEach(majLiensChamp);
  document.addEventListener("input", e => majLiensChamp(e.target));
  // ⌘ clic (ou Ctrl clic) sur un lien écrit dans un champ : l'ouvre directement
  document.addEventListener("click", e => {
    if (e.target.closest?.("a.lien-auto")) { e.stopPropagation(); return; }   // ne pas ouvrir la carte en dessous
    const el = e.target; if (!(e.metaKey || e.ctrlKey) || !el.matches?.("textarea, input")) return;
    const v = el.value, c = el.selectionStart ?? 0; let m; RX_URL.lastIndex = 0;
    while ((m = RX_URL.exec(v))) if (c >= m.index && c <= m.index + m[1].length) { window.open(hrefDe(m[1]), "_blank", "noopener"); break; }
  }, true);

  // ═══════════════ Nouvelle version de l'appli : bandeau « Recharger »
  {
    const empreinte = async () => { const r = await fetch("index.html", { method: "HEAD", cache: "no-store" }); return (r.headers.get("Last-Modified") || "") + (r.headers.get("Content-Length") || ""); };
    let ref = null;
    const verifier = async () => {
      try {
        const e = await empreinte(); if (ref === null) { ref = e; return; }
        if (e && e !== ref && !$(".maj-bandeau")) {
          const b = document.createElement("div"); b.className = "maj-bandeau";
          b.innerHTML = `<span>✨ Une nouvelle version de Cockpit Projet est disponible.</span><button class="btn small">🔄 Recharger</button>`;
          b.querySelector("button").onclick = () => location.reload();
          document.body.appendChild(b);
        }
      } catch (e) {}
    };
    verifier(); setInterval(verifier, 30000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) verifier(); });
  }
