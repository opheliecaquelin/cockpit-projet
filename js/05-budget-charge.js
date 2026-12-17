// Cockpit Projet · 05-budget-charge.js : Budget détaillé, modules optionnels, météo, RACI et charge, analyse du backlog, impression, flash report.
// Les fichiers js/ se chargent dans l'ordre (voir index.html) et partagent leurs déclarations.
"use strict";

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Budget détaillé
  // ═══════════════════════════════════════════════════════════════
  const CATS_BUDGET = { interne: "👥 Interne (jours de l'équipe)", externe: "🤝 Prestations externes", licences: "💿 Licences / abonnement", integrateur: "🧩 Intégrateur", run: "🔁 Coûts de run annuels", materiel: "🖥️ Matériel / infrastructure", autre: "📦 Autre" };
  // ordre proposé selon l'approche : en buy, licences, intégrateur et run d'abord
  const catsBudget = p => { const o = estBuy(p) ? ["licences", "integrateur", "run", "interne", "externe", "materiel", "autre"] : estMake(p) ? ["interne", "externe", "materiel", "licences", "run", "autre", "integrateur"] : Object.keys(CATS_BUDGET); return o.map(k => [k, CATS_BUDGET[k]]); };
  const num = v => { const n = parseFloat(String(v ?? "").replace(/\s/g, "").replace(",", ".")); return isFinite(n) ? n : 0; };
  function budgetDe(p) { const b = p.budget; b.lignes = b.lignes || []; b.points = b.points || []; return b; }
  const rafLigne = l => l.raf === "" || l.raf == null ? Math.max(0, num(l.prevu) - num(l.consomme)) : num(l.raf);
  function totauxBudget(p) {
    const b = budgetDe(p); const L = b.lignes;
    const prevu = L.length ? L.reduce((n, l) => n + num(l.prevu), 0) : num(b.montant);
    const engage = L.reduce((n, l) => n + num(l.engage), 0), consomme = L.reduce((n, l) => n + num(l.consomme), 0);
    const raf = L.length ? L.reduce((n, l) => n + rafLigne(l), 0) : Math.max(0, prevu - consomme);
    const atterrissage = consomme + raf;
    return { prevu, engage, consomme, raf, atterrissage, ecart: atterrissage - prevu, conso: prevu ? consomme / prevu : 0, enveloppe: num(b.montant) };
  }
  const fmtB = (p, v) => `${new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(v)} ${UNITES[p.budget.unite] || ""}`;
  function meteoBudget(p) {
    const T = totauxBudget(p); if (!T.prevu) return null;
    const r = T.atterrissage / T.prevu;
    return r > 1.1 ? "orage" : r > 1.02 ? "pluie" : r > 0.98 && T.conso > (avancementTemps(p)?.pct ?? 1) + 0.15 ? "nuage" : "soleil";
  }

  // Courbe : consommé, engagé et atterrissage à chaque point budgétaire, avec le budget prévu
  function courbeBudget(p, W = 640, H = 220) {
    const b = budgetDe(p); const T = totauxBudget(p);
    const pts = [...b.points].sort((x, y) => x.date.localeCompare(y.date));
    if (!pts.length || pts[pts.length - 1].date !== today()) pts.push({ date: today(), consomme: T.consomme, engage: T.engage, atterrissage: T.atterrissage, prevu: T.prevu, live: true });
    const d0 = p.dateDebut && p.dateDebut < pts[0].date ? p.dateDebut : pts[0].date;
    const d1 = p.dateFin && p.dateFin > today() ? p.dateFin : addJ(today(), 30);
    const max = Math.max(1, T.prevu, ...pts.map(x => Math.max(x.atterrissage || 0, x.engage || 0, x.consomme || 0))) * 1.1;
    const L = 56, R = W - 12, Hh = H - 26; const x = echelle(d0, d1, L, R); const y = v => 8 + (1 - v / max) * (Hh - 8);
    const serie = (k, cls) => pts.length > 1 ? `<polyline points="${pts.map(q => `${x(q.date)},${y(q[k] || 0)}`).join(" ")}" class="bc-l ${cls}"/>` : "";
    const dots = (k, cls) => pts.map(q => `<circle cx="${x(q.date)}" cy="${y(q[k] || 0)}" r="3.5" class="bc-d ${cls}"><title>${fmtDate(q.date)} · ${fmtB(p, q[k] || 0)}${q.commentaire ? " · " + esc(q.commentaire) : ""}</title></circle>`).join("");
    const grad = [0, .25, .5, .75, 1].map(f => { const v = max * f; return `<line x1="${L}" y1="${y(v)}" x2="${R}" y2="${y(v)}" class="hf-grid"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="hf-t s">${new Intl.NumberFormat(localeTag(), { notation: "compact", maximumFractionDigits: 1 }).format(v)}</text>`; }).join("");
    let mois = ""; for (let m = d0.slice(0, 7), i = 0; m <= d1.slice(0, 7); m = moisSuivant(m), i++) { const dd = m + "-01"; if (dd >= d0 && (diffJ(d0, d1) < 400 || i % 2 === 0)) mois += `<text x="${x(dd)}" y="${H - 6}" class="hf-mois" text-anchor="middle">${nomMoisCourt(m)}</text>`; }
    return `<svg class="hfrise" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution du budget">${grad}${mois}
      ${T.prevu ? `<line x1="${L}" y1="${y(T.prevu)}" x2="${R}" y2="${y(T.prevu)}" class="bc-prevu"/><text x="${R}" y="${y(T.prevu) - 5}" text-anchor="end" class="hf-t s">prévu ${fmtB(p, T.prevu)}</text>` : ""}
      <line x1="${x(today())}" y1="4" x2="${x(today())}" y2="${Hh}" class="hf-today"/>
      ${serie("atterrissage", "att")}${serie("engage", "eng")}${serie("consomme", "con")}${dots("atterrissage", "att")}${dots("engage", "eng")}${dots("consomme", "con")}</svg>`;
  }
  const legendeBudget = `<div class="cp-legend" style="margin-left:0"><span><i style="background:#1f4e79"></i>Consommé</span><span><i style="background:#8fa6bf"></i>Engagé</span><span><i style="background:#d9822b"></i>Atterrissage (consommé + reste à faire)</span><span><i style="background:#2e7d5b;border-radius:0;height:2px"></i>Budget prévu</span></div>`;
  function tuilesBudget(p) {
    const T = totauxBudget(p); const av = avancementTemps(p);
    return `<div class="hf-tiles">
      <div><span>📋 Prévu</span><b>${fmtB(p, T.prevu)}</b><small>${T.enveloppe && Math.abs(T.enveloppe - T.prevu) > 0.01 ? `enveloppe ${fmtB(p, T.enveloppe)}` : "&nbsp;"}</small></div>
      <div><span>✍️ Engagé</span><b>${fmtB(p, T.engage)}</b><small>${T.prevu ? Math.round(T.engage / T.prevu * 100) + " % du prévu" : ""}</small></div>
      <div class="${av && T.conso > av.pct + 0.15 ? "warn" : ""}"><span>💸 Consommé</span><b>${fmtB(p, T.consomme)}</b><small>${Math.round(T.conso * 100)} %${av ? ` · temps écoulé ${Math.round(av.pct * 100)} %` : ""}</small></div>
      <div><span>⏳ Reste à faire</span><b>${fmtB(p, T.raf)}</b><small>&nbsp;</small></div>
      <div class="${T.ecart > 0.005 * T.prevu ? "warn" : ""}"><span>🎯 Atterrissage</span><b>${fmtB(p, T.atterrissage)}</b><small class="${T.ecart > 0 ? "txt-danger" : "txt-ok"}">${T.ecart > 0 ? "+" : ""}${fmtB(p, T.ecart)} ${T.ecart > 0 ? "de dépassement" : "de marge"}</small></div>
    </div>`;
  }

  function vueBudget() {
    const p = proj(); const b = budgetDe(p); const T = totauxBudget(p); const m = meteoBudget(p);
    const parCat = Object.keys(CATS_BUDGET).map(k => ({ k, L: b.lignes.filter(l => l.categorie === k) })).filter(x => x.L.length);
    const cell = (l, f, ph = "") => `<input class="inp num" data-bl="${l.id}" data-f="${f}" value="${esc(l[f] ?? "")}" placeholder="${ph}" inputmode="decimal">`;
    return `
      <div class="toolbar"><h2 style="margin:0">💶 Budget</h2><span class="muted">montants en ${UNITES[b.unite]}</span>
        ${m ? `<span class="pill ${m === "soleil" ? "ok" : m === "nuage" ? "soft" : "warn"}" title="Proposée à partir de l'atterrissage et du rythme de consommation">Météo suggérée : ${METEO[m][0]} ${METEO[m][1]}</span>` : ""}
        <span class="spacer"></span><button class="btn ghost small" data-act="bu-csv">📊 Export CSV</button><button class="btn small" data-act="bu-point">📸 Enregistrer un point budgétaire</button></div>
      ${tuilesBudget(p)}
      ${estEss() && !esEdite("budget") && b.lignes.length ? budgetLecture(p, b, T) : `${estEss() && b.lignes.length ? `<div class="es-edit-barre"><span class="es-petit">Mode saisie : postes budgétaires</span>${esBtnE("Terminer", "budget", "", true)}</div>` : ""}
      <section class="panel" style="margin-bottom:16px">
        <div class="row" style="margin-bottom:8px"><h3 style="margin:0">Postes budgétaires</h3><span class="spacer"></span>
          <select class="inp" id="buCat" style="width:auto">${catsBudget(p).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select><button class="btn small ghost" data-act="bu-ajout">＋ Poste</button></div>
        ${b.lignes.length ? `<div class="pl-table">
          <div class="pl-tr pl-th bud"><span>Poste</span><span>Prévu</span><span>Engagé</span><span>Consommé</span><span title="Laisse vide pour « prévu − consommé »">Reste à faire</span><span>Atterrissage</span><span>Écart</span><span></span></div>
          ${parCat.map(({ k, L }) => `<div class="pl-tr bud-cat">${CATS_BUDGET[k]}</div>${L.map(l => { const att = num(l.consomme) + rafLigne(l); const ec = att - num(l.prevu); return `
            <div class="pl-tr bud"><input class="inp" data-bl="${l.id}" data-f="poste" value="${esc(l.poste)}" placeholder="Ex : développement, recette…">${cell(l, "prevu")}${cell(l, "engage")}${cell(l, "consomme")}${cell(l, "raf", new Intl.NumberFormat(localeTag()).format(rafLigne(l)))}
              <span class="num-txt">${new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(att)}</span><span class="num-txt ${ec > 0.005 ? "txt-danger" : ec < -0.005 ? "txt-ok" : ""}">${ec > 0 ? "+" : ""}${new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(ec)}</span>
              <button class="x-btn" data-act="bu-suppr" data-id="${l.id}" title="Supprimer">✕</button></div>`; }).join("")}`).join("")}
          <div class="pl-tr bud bud-tot"><b>Total</b><b class="num-txt">${new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(T.prevu)}</b><b class="num-txt">${new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(T.engage)}</b><b class="num-txt">${new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(T.consomme)}</b><b class="num-txt">${new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(T.raf)}</b><b class="num-txt">${new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(T.atterrissage)}</b><b class="num-txt ${T.ecart > 0.005 ? "txt-danger" : "txt-ok"}">${T.ecart > 0 ? "+" : ""}${new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(T.ecart)}</b><span></span></div>
        </div>` : `<p class="muted">Aucun poste. Ajoute des postes (interne, prestations, licences…) pour suivre prévu, engagé et consommé. En attendant, l'enveloppe de la fiche d'identité (${fmtMontant(b) || "non renseignée"}) sert de budget prévu.</p>`}
        <p class="aide" style="margin:8px 0 0"><b>Engagé</b> = commandé ou contractualisé · <b>Consommé</b> = réellement dépensé · <b>Reste à faire</b> = ce qu'il faudra encore dépenser (vide = prévu − consommé) · <b>Atterrissage</b> = consommé + reste à faire.</p>
      </section>`}
      ${blocRenouvellements(p)}
      <div class="two-col" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)">
        <section class="panel"><h3>📈 Évolution</h3>${b.points.length ? "" : `<p class="muted" style="margin:0 0 6px;font-size:.86rem">Enregistre un point budgétaire régulièrement (par exemple avant chaque copil) pour tracer la courbe.</p>`}${graphe(w => courbeBudget(p, w), Math.min(760, largeurDispo() * 0.58))}${legendeBudget}</section>
        <section class="panel"><h3>📸 Points budgétaires</h3>
          ${b.points.length ? b.points.slice().sort((x, y) => y.date.localeCompare(x.date)).map(q => `<div class="kv"><span>${fmtDate(q.date)}${q.commentaire ? `<div class="muted" style="font-size:.78rem">${esc(q.commentaire)}</div>` : ""}</span><span style="text-align:right">${fmtB(p, q.consomme)} <span class="muted">consommé</span><br><span class="muted" style="font-size:.8rem">atterrissage ${fmtB(p, q.atterrissage)}</span> <button class="x-btn" data-act="bu-point-suppr" data-id="${q.id}" title="Supprimer">✕</button></span></div>`).join("") : `<p class="muted">Aucun point enregistré.</p>`}
        </section>
      </div>`;
  }

  // Budget en lecture : une barre globale, une barre par poste (consommé, reste à faire, prévu, dépassement)
  function budgetLecture(p, b, T) {
    const f = v => new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(v);
    const L = b.lignes.map(l => { const att = num(l.consomme) + rafLigne(l); return { nom: l.poste || CATS_BUDGET[l.categorie]?.replace(/^\S+\s/, "") || "Poste", prevu: num(l.prevu), conso: num(l.consomme), att, ec: att - num(l.prevu) }; });
    const mx = Math.max(T.prevu, T.atterrissage, ...L.map(x => Math.max(x.prevu, x.att))) || 1;
    const barre = (x, max, grand = false) => { const pc = v => Math.max(0, Math.min(100, v / max * 100));
      return `<span class="es-bu-barre ${grand ? "grand" : ""}"><span class="conso" style="width:${pc(x.conso)}%"></span><span class="raf" style="left:${pc(x.conso)}%;width:${pc(Math.min(x.att, x.prevu) - x.conso)}%"></span>${x.att > x.prevu ? `<span class="depasse" style="left:${pc(x.prevu)}%;width:${pc(x.att - x.prevu)}%"></span>` : ""}<span class="prevu" style="left:${pc(x.prevu)}%" title="Prévu ${f(x.prevu)}"></span></span>`; };
    const pires = L.filter(x => x.ec > 0.005).sort((a, b) => b.ec - a.ec);
    const tps = avancementTemps(p)?.pct;
    return `<section class="panel es-bu-lecture">
      <div class="es-bu-tete"><h3>Prévu, consommé, atterrissage</h3><span class="es-petit">montants en ${UNITES[b.unite]}${tps != null ? ` · temps écoulé ${Math.round(tps * 100)} %` : ""}</span><span class="spacer"></span>${esBtnE("Modifier les postes", "budget", "1")}</div>
      <div class="es-bu-global"><div class="es-bu-chiffres"><span>Consommé <b>${f(T.consomme)}</b></span><span>Prévu <b>${f(T.prevu)}</b></span><span>Atterrissage <b class="${T.ecart > 0.005 ? "rouge" : "vert"}">${f(T.atterrissage)}</b></span></div>${barre({ conso: T.consomme, prevu: T.prevu, att: T.atterrissage }, mx, true)}
        <div class="es-bu-leg"><span><i class="conso"></i>consommé</span><span><i class="raf"></i>reste à faire</span><span><i class="depasse"></i>dépassement</span><span><i class="prevu"></i>prévu</span></div></div>
      <h3>Par poste${pires.length ? ` · le dépassement vient de ${pires.slice(0, 2).map(x => `« ${esc(x.nom)} »`).join(" et ")}` : ""}</h3>
      <div class="es-bu-postes">${L.map(x => `<div class="es-bu-poste"><span class="es-bu-nom">${esc(x.nom)}</span>${barre(x, mx)}<span class="es-bu-ec ${x.ec > 0.005 ? "rouge" : ""}">${x.ec > 0.005 ? `+${f(x.ec)}` : x.ec < -0.005 ? `${f(x.ec)}` : "dans le budget"}</span></div>`).join("")}</div></section>`;
  }

  function exporterCSVBudget(p) {
    const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`; const b = budgetDe(p);
    const rows = b.lignes.map(l => [CATS_BUDGET[l.categorie].replace(/^\S+\s/, ""), l.poste, num(l.prevu), num(l.engage), num(l.consomme), rafLigne(l), num(l.consomme) + rafLigne(l), num(l.consomme) + rafLigne(l) - num(l.prevu)]);
    const cols = ["Catégorie", "Poste", "Prévu", "Engagé", "Consommé", "Reste à faire", "Atterrissage", "Écart"];
    telecharger(`budget-${(p.code || p.nom).replace(/[^\w-]+/g, "_")}-${today()}.csv`, "﻿" + [cols.map(q).join(";"), ...rows.map(r => r.map(v => q(typeof v === "number" ? String(v).replace(".", ",") : v)).join(";"))].join("\n"), "text/csv;charset=utf-8");
    toast("📊 Budget exporté en CSV");
  }

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !el.dataset.act.startsWith("bu-")) return;
    const p = proj(); if (!p) return; const b = budgetDe(p); const { act, id } = el.dataset;
    if (act === "bu-ajout") { b.lignes.push({ id: uid(), categorie: $("#buCat").value, poste: "", prevu: "", engage: "", consomme: "", raf: "" }); save(); render(); setTimeout(() => { const ins = $$("[data-f=poste]"); ins[ins.length - 1]?.focus(); }, 0); }
    if (act === "bu-suppr") { if (!confirm("Supprimer ce poste budgétaire ?")) return; b.lignes = b.lignes.filter(l => l.id !== id); save(); render(); }
    if (act === "bu-point") {
      const com = prompt("Point budgétaire du " + fmtDate(today()) + "\nCommentaire (facultatif) :", ""); if (com === null) return;
      const T = totauxBudget(p); b.points = b.points.filter(x => x.date !== today());
      b.points.push({ id: uid(), date: today(), prevu: T.prevu, engage: T.engage, consomme: T.consomme, atterrissage: T.atterrissage, commentaire: com.trim() });
      save(); render(); toast("📸 Point budgétaire enregistré");
    }
    if (act === "bu-point-suppr") { b.points = b.points.filter(x => x.id !== id); save(); render(); }
    if (act === "bu-csv") exporterCSVBudget(p);
  });
  document.addEventListener("change", e => {
    const d = e.target.dataset || {}; if (!d.bl) return;
    const p = proj(); const l = budgetDe(p).lignes.find(x => x.id === d.bl); if (!l) return;
    l[d.f] = d.f === "poste" ? e.target.value : e.target.value.trim() === "" ? "" : String(num(e.target.value));
    save();
    setTimeout(() => { const a = document.activeElement; const sel = a?.dataset?.bl ? `[data-bl="${a.dataset.bl}"][data-f="${a.dataset.f}"]` : null; render(); if (sel) $(sel)?.focus(); }, 0);
  });

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Modules optionnels (budget, charge) par projet
  // ═══════════════════════════════════════════════════════════════
  const opt = (p, k) => !!p?.options?.[k];
  const moduleActif = (p, id) => (id !== "budget" || opt(p, "budget")) && !masque(p, id);

  // ═══════════════ Météo historisée (copil après copil)
  const NIV_METEO = { soleil: 4, nuage: 3, pluie: 2, orage: 1 };
  function histoMeteo(pl, jusqua) {
    const nums = numerosCopil(pl);
    return pl.reunions.filter(r => r.type === "copil" && !r.annulee && r.prep?.meteo && Object.values(r.prep.meteo).some(Boolean) && (!jusqua || r.date <= jusqua))
      .sort((a, b) => a.date.localeCompare(b.date)).map(r => ({ r, n: nums.get(r.id), m: r.prep.meteo }));
  }
  function evolutionMeteo(p, pl, { jusqua, W = 620, compact = false } = {}) {
    const H = histoMeteo(pl, jusqua).slice(-12);
    if (!H.length) return `<p class="muted" style="margin:0;font-size:.86rem">Pas encore d'historique : la météo saisie à chaque copil (onglet Préparer le copil) construira la courbe.</p>`;
    const axes = Object.keys(AXES_METEO).filter(a => a !== "budget" || opt(p, "budget"));
    // dessin à la largeur W : redessiné à la largeur réelle de la carte (voir graphe / ajusterGraphes)
    const dessin = W => {
    const L = 44, R = W - 46, h = compact ? 118 : 146, top = 14, bas = h - 26;
    const xs = i => H.length === 1 ? (L + R) / 2 : L + i * (R - L) / (H.length - 1);
    const y = v => top + (4 - v) * (bas - top) / 3;
    const cle = v => Object.keys(NIV_METEO).find(k => NIV_METEO[k] === v);
    let svg = [4, 3, 2, 1].map(v => `<line x1="${L}" y1="${y(v)}" x2="${R}" y2="${y(v)}" class="hf-grid"/><circle cx="${L - 18}" cy="${y(v)}" r="5" class="mt-d m-${cle(v)}"><title>${METEO[cle(v)][1]}</title></circle>`).join(""); // axe : pastilles de couleur (les emojis sont retirés à l'affichage)
    const pts = H.map((x, i) => x.m.global ? { cx: xs(i), cy: y(NIV_METEO[x.m.global]), x } : null).filter(Boolean);
    if (pts.length > 1) svg += `<polyline points="${pts.map(q => q.cx + "," + q.cy).join(" ")}" class="mt-l"/>`;
    svg += pts.map(q => `<circle cx="${q.cx}" cy="${q.cy}" r="6" class="mt-d m-${q.x.m.global}"><title>Copil n°${q.x.n} · ${fmtDate(q.x.r.date)} · ${METEO[q.x.m.global][1]}</title></circle>`).join("");
    svg += H.map((x, i) => `<text x="${xs(i)}" y="${h - 7}" text-anchor="middle" class="hf-t s">n°${x.n} · ${fmtJM(x.r.date)}</text>`).join("");
    return `<svg class="hfrise" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-label="Évolution de la météo du projet">${svg}</svg>`;
    };
    const grille = `<table class="mt-grille"><thead><tr><th></th>${H.map(x => `<th>n°${x.n}</th>`).join("")}</tr></thead><tbody>${axes.map(a => `<tr><td>${AXES_METEO[a]}</td>${H.map((x, i) => {
      const v = x.m[a]; const pv = i ? H[i - 1].m[a] : null; const t = v && pv ? Math.sign(NIV_METEO[v] - NIV_METEO[pv]) : 0;
      return `<td title="${v ? METEO[v][1] : "non renseignée"}">${v ? METEO[v][0] : "·"}${t > 0 ? `<small class="txt-ok">↗</small>` : t < 0 ? `<small class="txt-danger">↘</small>` : ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table>`;
    return `${graphe(dessin, W)}${compact ? "" : grille}`;
  }
  function panneauMeteo(p) {
    const pl = p.planning; const H = pl?.methode ? histoMeteo(pl) : [];
    const der = H[H.length - 1];
    return `<div class="row" style="margin-bottom:8px"><h3 style="margin:0">🌤️ Météo du projet</h3><span class="spacer"></span>${pl?.methode ? `<span class="link" data-act="in-go-copil">Préparer le copil →</span>` : ""}</div>
      ${der ? `<div class="row" style="gap:10px;margin-bottom:6px"><span style="font-size:2rem">${der.m.global ? METEO[der.m.global][0] : "—"}</span><div><b>${der.m.global ? METEO[der.m.global][1] : "Météo générale non renseignée"}</b><div class="muted" style="font-size:.8rem">Copil n°${der.n} du ${fmtDate(der.r.date)}</div></div></div><div class="meteo-fluide">${evolutionMeteo(p, pl, { W: 330, compact: true })}</div>`
        : `<p class="muted" style="margin:0">Aucune météo enregistrée. Elle se saisit en préparant chaque copil.</p>`}`;
  }

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Brique Parties prenantes : matrice RACI + charge
  // ═══════════════════════════════════════════════════════════════
  const RACI = { R: ["Réalise", "r"], A: ["Approuve (responsable final)", "a"], C: ["Consulté", "c"], I: ["Informé", "i"] };
  const ACTIVITES_TYPES = ["Pilotage du projet", "Expression du besoin", "Rédaction des spécifications", "Validation des spécifications", "Réalisation", "Recette", "Validation des livrables", "Mise en production", "Conduite du changement / communication"];
  Object.assign(ui, { vuePP: "fiche", annuVue: "liste" });
  const VUES_PP = [{ id: "fiche", nom: "Fiche", emoji: "🪪" }, { id: "raci", nom: "Matrice RACI", emoji: "🧩" }, { id: "charge", nom: "Charge", emoji: "📊", opt: "charge" }, { id: "benefices", nom: "Bénéfices", emoji: "🎯" }];
  function raciDe(p) { p.raci = p.raci || { activites: [], cells: {} }; return p.raci; }
  const prenomNom = n => { const m = String(n || "?").trim().split(/\s+/); return m.length > 1 ? `${m[0]} ${m[m.length - 1][0]}.` : m[0]; };

  function vuePartiesPrenantes() {
    const p = proj();
    if (ui.vuePP === "charge" && opt(p, "charge")) return esLecture("charge", vueCharge(p), "jours prévus par personne et par mois");
    if (ui.vuePP === "raci") return vueRaci(p);
    if (ui.vuePP === "benefices") return vueBenefices(p);
    return vueIdentite();
  }

  function vueRaci(p) {
    const R = raciDe(p); const I = p.interlocuteurs;
    if (!I.length) return `<div class="empty"><span class="big">🧩</span>Ajoute d'abord des interlocuteurs dans la <span class="link" data-act="module" data-id="identite">fiche d'identité</span>.</div>`;
    const cell = (a, i) => { const v = R.cells[a.id]?.[i.id] || ""; return `<button class="raci-cell ${v ? "raci-" + RACI[v][1] : ""}" data-act="pp-cell" data-a="${a.id}" data-i="${i.id}" title="${v ? RACI[v][0] : "Cliquer pour choisir R, A, C ou I"}">${v || "·"}</button>`; };
    const alerte = a => { const vals = I.map(i => R.cells[a.id]?.[i.id]).filter(Boolean); const nA = vals.filter(v => v === "A").length, nR = vals.filter(v => v === "R").length;
      return nA !== 1 || !nR ? `<span class="raci-warn" title="${[nA === 0 ? "Aucun A (qui approuve ?)" : nA > 1 ? `${nA} A : un seul responsable final recommandé` : "", !nR ? "Aucun R (qui réalise ?)" : ""].filter(Boolean).join(" · ")}">⚠️</span>` : `<span class="raci-ok" title="Un A et au moins un R">✓</span>`; };
    const proposables = [...new Set([...(p.planning?.phases || []).map(ph => ph.nom), ...ACTIVITES_TYPES])].filter(n => !R.activites.some(a => a.nom.toLowerCase() === n.toLowerCase()));
    return `
      <div class="toolbar cp-tools"><h2 style="margin:0">🧩 Matrice RACI</h2><span class="muted">qui fait quoi</span><span class="spacer"></span>
        ${proposables.length ? `<button class="btn ghost small" data-act="pp-proposer">✨ Proposer des activités</button>` : ""}
        <button class="btn ghost small" data-act="pp-csv">📊 Export CSV</button><button class="btn small" data-act="capture">⛶ Mode capture</button></div>
      <button class="btn ghost small cp-exit" data-act="quit-capture">✕ Quitter le mode capture (Échap)</button>
      <div class="copil hslide">
        <div class="cp-head"><div class="project-emoji" style="width:44px;height:44px;font-size:1.5rem" data-mono="${esc(monoProjet(p))}">${esc(p.emoji)}</div><div><div class="cp-proj">${esc(p.nom)} — Matrice RACI</div><div class="muted">Situation au ${fmtDate(today())}</div></div></div>
        <div class="raci-wrap"><table class="raci">
          <thead><tr><th class="raci-act">Activité / livrable</th>${I.map(i => { const x = personne(i.personneId); return `<th title="${esc(x?.nom || "?")} · ${esc(i.role)}"><div class="raci-nom">${esc(prenomNom(x?.nom))}</div><div class="raci-role">${esc(i.role)}</div></th>`; }).join("")}<th></th></tr></thead>
          <tbody>${R.activites.map(a => `<tr><td class="raci-act"><input class="inp" data-pp-act="${a.id}" value="${esc(a.nom)}"></td>${I.map(i => `<td>${cell(a, i)}</td>`).join("")}<td class="raci-fin">${alerte(a)}<button class="x-btn cp-tools" data-act="pp-act-suppr" data-id="${a.id}" title="Supprimer">✕</button></td></tr>`).join("")}
            <tr class="cp-tools"><td class="raci-act" colspan="${I.length + 2}"><div class="row" style="flex-wrap:nowrap"><input class="inp" id="ppNouv" placeholder="Nouvelle activité ou livrable…"><button class="btn small" data-act="pp-act-ajout">＋ Ajouter</button></div></td></tr>
          </tbody></table></div>
        <div class="cp-legend" style="margin-left:0">${Object.entries(RACI).map(([k, [lib, c]]) => `<span><b class="raci-cell raci-${c} mini">${k}</b> ${lib}</span>`).join("")}<span>⚠️ = pas exactement un A, ou aucun R</span></div>
      </div>
      <p class="aide-i muted cp-tools" style="font-size:.82rem;margin-top:10px">Clique sur une case pour passer de vide à R, A, C, I. Les colonnes suivent les interlocuteurs de la fiche d'identité.</p>`;
  }

  // ─── Charge des parties prenantes (jours prévus par mois)
  const capacite = x => num(x?.capacite) || 18;
  // Absences (congés, formation…) : elles réduisent la disponibilité du mois au prorata des jours ouvrés
  const absencesDe = x => Array.isArray(x?.absences) ? x.absences.filter(a => a?.debut) : [];
  function joursOuvresMois(mois) { let n = 0; for (let d = mois + "-01"; d.slice(0, 7) === mois; d = addJ(d, 1)) if (!nonOuvre(d)) n++; return n; }
  function joursAbsents(x, mois) {
    const d0 = mois + "-01", d1 = addJ(moisSuivant(mois) + "-01", -1); const vus = new Set();
    absencesDe(x).forEach(a => { const f = a.fin && a.fin >= a.debut ? a.fin : a.debut; for (let d = a.debut < d0 ? d0 : a.debut, k = 0; d <= (f > d1 ? d1 : f) && k < 40; d = addJ(d, 1), k++) if (!nonOuvre(d)) vus.add(d); });
    return vus.size;
  }
  function dispoMois(x, mois) {
    const cap = capacite(x); const abs = absencesDe(x).length ? joursAbsents(x, mois) : 0; if (!abs) return cap;
    const ouv = joursOuvresMois(mois) || 21; return Math.max(0, Math.round(cap * Math.max(0, ouv - abs) / ouv * 10) / 10);
  }
  const libAbs = (x, mois) => { const n = absencesDe(x).length ? joursAbsents(x, mois) : 0; return n ? `absent·e ${n} j` : ""; };
  function moisEntre(d0, d1) { const L = []; for (let m = d0.slice(0, 7); m <= d1.slice(0, 7) && L.length < 36; m = moisSuivant(m)) L.push(m); return L; }
  const libMois = (m, i) => `${nomMoisCourt(m)}${m.endsWith("-01") || i === 0 ? " " + m.slice(2, 4) : ""}`;
  function chargeDe(p) { p.charge = p.charge || {}; return p.charge; }
  // temps réellement passé (jours), même découpage que la charge prévue
  function chargeReelDe(p) { p.chargeReel = p.chargeReel || {}; return p.chargeReel; }
  Object.assign(ui, { chargeVue: "prevu" });
  function chargeTotale(personneId, mois) {
    let tot = 0; const det = [];
    S.projets.filter(q => opt(q, "charge")).forEach(q => q.interlocuteurs.filter(i => i.personneId === personneId).forEach(i => { const v = num(q.charge?.[i.id]?.[mois]); if (v) { tot += v; det.push(`${q.nom} : ${v} j`); } }));
    return { tot, det };
  }
  const classeCharge = (tot, cap) => !tot ? "" : tot > cap ? "c-sur" : tot >= cap * 0.8 ? "c-plein" : "c-ok";
  function vueCharge(p) {
    const reel = ui.chargeVue === "reel"; const P = chargeDe(p); const C = reel ? chargeReelDe(p) : P; const I = p.interlocuteurs;
    const fmtJ = v => new Intl.NumberFormat(localeTag()).format(Math.round(v * 10) / 10);
    const d0 = p.dateDebut || today(); const d1 = p.dateFin || (p.planning?.methode ? horizon(p, p.planning) : addJ(d0, 365));
    const M = moisEntre(d0, d1);
    if (!I.length) return `<div class="empty"><span class="big">📊</span>Ajoute d'abord des interlocuteurs dans la <span class="link" data-act="module" data-id="identite">fiche d'identité</span>.</div>`;
    const totMois = m => I.reduce((n, i) => n + num(C[i.id]?.[m]), 0);
    const total = M.reduce((n, m) => n + totMois(m), 0);
    const jh = opt(p, "budget") && p.budget.unite === "jh" ? totauxBudget(p).prevu : 0;
    return `
      <div class="toolbar"><h2 style="margin:0">📊 Charge des parties prenantes</h2>
        <div class="seg2" style="width:auto"><button class="${!reel ? "on" : ""}" data-act="pp-chvue" data-id="prevu">📅 Prévu</button><button class="${reel ? "on" : ""}" data-act="pp-chvue" data-id="reel">⏱️ Temps passé</button></div>
        <span class="muted">${reel ? "jours réellement passés par mois, comparés au prévu" : "jours prévus par mois sur ce projet"}</span><span class="spacer"></span>
        <button class="btn ghost small" data-act="estim-aide">Aide à l'estimation</button><button class="btn ghost small" data-act="pp-voir-global">👥 Charge tous projets</button></div>
      ${reel ? "" : bandeauSurcharge(p)}
      <div class="panel" style="padding:8px 0">
        <div class="charge-wrap"><table class="charge">
          <thead><tr><th class="ch-nom">Personne</th>${M.map((m, i) => `<th class="${m === today().slice(0, 7) ? "ch-cour" : ""}">${libMois(m, i)}</th>`).join("")}<th>Total</th></tr></thead>
          <tbody>${I.map(i => { const x = personne(i.personneId); const cap = capacite(x); const tot = M.reduce((n, m) => n + num(C[i.id]?.[m]), 0); return `
            <tr><td class="ch-nom"><b>${esc(x?.nom || "?")}</b><div class="muted" style="font-size:.76rem">${esc(i.role)} · dispo ${cap} j/mois <button class="lien-mini" data-act="pp-remplir" data-id="${i.id}" title="Mettre le même nombre de jours sur tous les mois">⇥ remplir</button> <button class="lien-mini lien-abs" data-act="pp-absences" data-id="${i.personneId}" title="Congés, formation, temps partiel… : la disponibilité du mois en tient compte">absences${absencesDe(x).length ? ` (${absencesDe(x).length})` : ""}</button></div></td>
              ${M.map(m => { const g = chargeTotale(i.personneId, m); if (reel) { const pv = num(P[i.id]?.[m]); const rv = C[i.id]?.[m]; const ec = rv != null && rv !== "" ? num(rv) - pv : null;
                return `<td class="${m === today().slice(0, 7) ? "ch-cour" : ""}"><input class="inp ch-in" data-ch="${i.id}" data-m="${m}" value="${esc(rv ?? "")}" inputmode="decimal" placeholder="${m <= today().slice(0, 7) && pv ? "?" : ""}">${pv || ec ? `<div class="ch-g ${ec == null ? "" : ec > 0.5 ? "c-sur" : ec < -0.5 ? "c-ok" : ""}" title="Prévu : ${fmtJ(pv)} j">prévu ${fmtJ(pv)}${ec ? ` · ${ec > 0 ? "+" : ""}${fmtJ(ec)}` : ""}</div>` : ""}</td>`; }
                const dm = dispoMois(x, m), ab = libAbs(x, m);
                return `<td class="${m === today().slice(0, 7) ? "ch-cour" : ""}"><input class="inp ch-in" data-ch="${i.id}" data-m="${m}" value="${esc(C[i.id]?.[m] ?? "")}" inputmode="decimal">${g.tot ? `<div class="ch-g ${classeCharge(g.tot, dm)}" title="Tous projets : ${g.tot} j sur ${dm} j disponibles${ab ? ` (${ab})` : ""}\n${g.det.join("\n")}">${dm ? Math.round(g.tot / dm * 100) + " %" : "absent·e"}</div>` : ""}${ab ? `<div class="ch-abs" title="Disponibilité du mois : ${dm} j au lieu de ${cap} j">${ab}</div>` : ""}</td>`; }).join("")}
              <td class="num-txt"><b>${new Intl.NumberFormat(localeTag()).format(tot)}</b></td></tr>`; }).join("")}
            <tr class="ch-tot"><td class="ch-nom"><b>Total projet</b>${reel ? `<div class="muted" style="font-size:.74rem">temps passé / prévu</div>` : ""}</td>${M.map(m => `<td class="num-txt">${totMois(m) ? fmtJ(totMois(m)) : ""}${reel ? `<div class="muted" style="font-size:.72rem">/ ${fmtJ(I.reduce((n, i) => n + num(P[i.id]?.[m]), 0))}</div>` : ""}</td>`).join("")}<td class="num-txt"><b>${fmtJ(total)}</b>${reel ? `<div class="muted" style="font-size:.72rem">/ ${fmtJ(M.reduce((n, m) => n + I.reduce((k, i) => k + num(P[i.id]?.[m]), 0), 0))}</div>` : ""}</td></tr>
          </tbody></table></div>
      </div>
      <p class="muted" style="font-size:.82rem;margin-top:10px">Sous chaque case, le pourcentage indique la charge de la personne <b>tous projets confondus</b> par rapport à sa disponibilité : <span class="ch-g c-ok">vert</span> &lt; 80 %, <span class="ch-g c-plein">orange</span> <span>de 80 à 100 %</span>, <span class="ch-g c-sur">rouge</span> surcharge. La disponibilité (18 j/mois par défaut) se règle dans l'annuaire ; elle baisse les mois où la personne est absente (bouton <b>absences</b> : congés, formation…).
        ${jh ? `<br>Charge totale prévue : <b>${new Intl.NumberFormat(localeTag()).format(total)} j</b>, soit ${Math.round(total / jh * 100)} % du budget prévu (${new Intl.NumberFormat(localeTag()).format(jh)} jours-homme).` : ""}</p>`;
  }

  // Vue tous projets (dans l'annuaire)
  function vueChargeGlobale() {
    const t = today(); const M = moisEntre(addJ(t, -31), addJ(t, 330));
    const gens = S.annuaire.filter(x => M.some(m => chargeTotale(x.id, m).tot)).sort((a, b) => a.nom.localeCompare(b.nom));
    return `
      <div class="toolbar"><button class="btn ghost small" data-act="reglages">← Réglages</button><h2 style="margin:0">👥 Annuaire</h2>${segAnnuaire()}<span class="muted">charge prévue, tous projets confondus</span></div>
      ${S.projets.some(q => opt(q, "charge")) ? "" : `<div class="alert">Aucun projet ne suit la charge. Active le module « Charge » dans la fiche d'identité d'un projet.</div>`}
      ${gens.length ? `<div class="panel" style="padding:8px 0"><div class="charge-wrap"><table class="charge">
        <thead><tr><th class="ch-nom">Personne</th><th>Dispo / mois</th>${M.map((m, i) => `<th class="${m === t.slice(0, 7) ? "ch-cour" : ""}">${libMois(m, i)}</th>`).join("")}</tr></thead>
        <tbody>${gens.map(x => `<tr><td class="ch-nom"><b>${esc(x.nom)}</b><div class="muted" style="font-size:.76rem">${esc([x.fonction, x.entite].filter(Boolean).join(" · "))}</div></td>
          <td><input class="inp ch-in" data-cap="${x.id}" value="${esc(x.capacite ?? "")}" placeholder="18" inputmode="decimal"></td>
          ${M.map(m => { const g = chargeTotale(x.id, m); const cap = dispoMois(x, m); const ab = libAbs(x, m); return `<td class="${m === t.slice(0, 7) ? "ch-cour" : ""}">${g.tot ? `<div class="ch-cell ${classeCharge(g.tot, cap)}" title="${g.det.join("\n")}${ab ? `\n${ab} : ${cap} j disponibles` : ""}"><b>${new Intl.NumberFormat(localeTag()).format(g.tot)} j</b><small>${cap ? Math.round(g.tot / cap * 100) + " %" : "absent·e"}</small></div>` : ""}${ab ? `<div class="ch-abs">${ab}</div>` : ""}</td>`; }).join("")}</tr>`).join("")}
        </tbody></table></div></div>` : `<div class="empty"><span class="big">📊</span>Aucune charge saisie sur les 12 prochains mois.</div>`}
      <p class="muted" style="font-size:.82rem;margin-top:10px">Survole une case pour voir le détail par projet. <span class="ch-g c-sur">Rouge</span> = la personne est sollicitée au-delà de sa disponibilité.</p>`;
  }
  const segAnnuaire = () => ""; // (Liste / Charge tous projets : désormais dans la ligne de sous-onglets)

  // ─── Événements
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    const { act, id } = el.dataset;
    if (act === "pp-annu") { ui.annuVue = id; render(); return; }
    if (act === "pp-annu-ouvrir") { ui.annuVue = id; allerA("annuaire"); return; }
    if (act === "in-go-copil") { ui.vueInst = "copil"; allerA("projet", "instances"); return; }
    if (!act.startsWith("pp-") && act !== "set-opt") return;
    const p = proj(); if (!p) return; const R = raciDe(p);
    switch (act) {
      case "set-opt": p.options = p.options || {}; p.options[id] = el.checked; save(); render(); toast(el.checked ? "Module activé" : "Module masqué (les données sont conservées)"); return;
      case "pp-vue": ui.vuePP = id; break;
      case "pp-cell": { const ordre = ["", "R", "A", "C", "I"]; const c = (R.cells[el.dataset.a] = R.cells[el.dataset.a] || {}); c[el.dataset.i] = ordre[(ordre.indexOf(c[el.dataset.i] || "") + 1) % 5]; save(); break; }
      case "pp-act-ajout": { const v = $("#ppNouv").value.trim(); if (!v) { $("#ppNouv").focus(); return; } R.activites.push({ id: uid(), nom: v }); save(); render(); setTimeout(() => $("#ppNouv")?.focus(), 0); return; }
      case "pp-act-suppr": if (!confirm("Supprimer cette activité ?")) return; R.activites = R.activites.filter(a => a.id !== id); delete R.cells[id]; save(); break;
      case "pp-proposer": {
        const L = [...new Set([...(p.planning?.phases || []).map(ph => ph.nom), ...ACTIVITES_TYPES])].filter(n => !R.activites.some(a => a.nom.toLowerCase() === n.toLowerCase()));
        L.forEach(n => R.activites.push({ id: uid(), nom: n })); save(); toast(`✨ ${L.length} activité(s) ajoutée(s) : supprime celles qui ne servent pas`); break;
      }
      case "pp-csv": {
        const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
        const cols = ["Activité", ...p.interlocuteurs.map(i => `${personne(i.personneId)?.nom || "?"} (${i.role})`)];
        const rows = R.activites.map(a => [a.nom, ...p.interlocuteurs.map(i => R.cells[a.id]?.[i.id] || "")]);
        telecharger(`raci-${(p.code || p.nom).replace(/[^\w-]+/g, "_")}.csv`, "﻿" + [cols.map(q).join(";"), ...rows.map(r => r.map(q).join(";"))].join("\n"), "text/csv;charset=utf-8");
        toast("📊 Matrice RACI exportée"); return;
      }
      case "pp-remplir": {
        const v = prompt("Nombre de jours par mois pour cette personne sur ce projet (laisse vide pour tout effacer) :", ""); if (v === null) return;
        const C = ui.chargeVue === "reel" ? chargeReelDe(p) : chargeDe(p); const d0 = p.dateDebut || today(); const d1 = p.dateFin || (p.planning?.methode ? horizon(p, p.planning) : addJ(d0, 365));
        C[id] = C[id] || {}; moisEntre(d0, d1).forEach(m => { if (v.trim() === "") delete C[id][m]; else C[id][m] = String(num(v)); }); save(); break;
      }
      case "pp-voir-global": ui.annuVue = "charge"; allerA("annuaire"); return;
      case "pp-absences": ouvrirPersonne(id, { retour: () => { closeModal(); render(); }, focusAbs: true }); return;
      case "pp-chvue": ui.chargeVue = id; ui.vuePP = "charge"; break;
      default: return;
    }
    render();
  });
  document.addEventListener("change", e => {
    const d = e.target.dataset || {};
    if (d.ch || d.cap) {
      if (d.ch) { const C = ui.chargeVue === "reel" ? chargeReelDe(proj()) : chargeDe(proj()); C[d.ch] = C[d.ch] || {}; const v = e.target.value.trim(); if (v === "") delete C[d.ch][d.m]; else C[d.ch][d.m] = String(num(v)); }
      else { const x = S.annuaire.find(y => y.id === d.cap); if (x) x.capacite = e.target.value.trim() === "" ? "" : String(num(e.target.value)); }
      save();
      setTimeout(() => { const a = document.activeElement; const sel = a?.dataset?.ch ? `[data-ch="${a.dataset.ch}"][data-m="${a.dataset.m}"]` : a?.dataset?.cap ? `[data-cap="${a.dataset.cap}"]` : null; render(); if (sel) $(sel)?.focus(); }, 0);
    }
  });
  document.addEventListener("input", e => {
    const id = e.target.dataset?.ppAct; if (!id) return;
    const a = raciDe(proj()).activites.find(x => x.id === id); if (a) { a.nom = e.target.value; save(); }
  });
  document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "ppNouv") $("[data-act=pp-act-ajout]")?.click(); });

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Analyse du backlog (import manuel d'un export CSV Jira / ClickUp…)
  // ═══════════════════════════════════════════════════════════════
  const OUTILS_BL = { jira: "Jira", clickup: "ClickUp", azure: "Azure DevOps", autre: "Autre outil" };
  const CATS_BL = { afaire: ["À faire", "#98a2b3"], encours: ["En cours", "#2e7d5b"], bloque: ["Bloqué", "#c0392b"], fait: ["Terminé", "#1c2434"] };
  const CHAMPS_BL = [
    ["k", "Identifiant", ["issue key", "cle", "key", "task id", "id", "work item id"]],
    ["t", "Titre", ["summary", "resume", "task name", "name", "titre", "title"]],
    ["type", "Type", ["issue type", "type de ticket", "work item type", "task type", "type"]],
    ["st", "Statut", ["status", "statut", "state", "etat"]],
    ["prio", "Priorité", ["priority", "priorite"]],
    ["qui", "Assigné à", ["assignee", "assignees", "assigned to", "responsable", "assigne"]],
    ["pts", "Points / estimation", ["custom field (story points)", "story points", "custom field (story point estimate)", "story point estimate", "sprint points", "points", "estimation", "effort"]],
    ["sprint", "Sprint", ["sprint", "sprints", "iteration path", "iteration"]],
    ["epic", "Epic / regroupement", ["epic link", "epic name", "parent summary", "custom field (epic link)", "parent", "epic", "list name", "liste", "area path"]],
    ["cree", "Date de création", ["created", "date created", "created date", "cree", "date de creation", "creation"]],
    ["resolu", "Date de fin réelle", ["resolved", "date closed", "date done", "closed date", "resolution date", "resolu", "date de resolution", "done date", "date de fin reelle"]],
    ["ech", "Échéance (due date)", ["due date", "date d'echeance", "echeance", "due", "target date", "date cible"]],
  ];
  Object.assign(ui, { blUnite: "auto" });
  const normTxt = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  function backlogDe(p) { p.backlog = p.backlog || {}; const b = p.backlog; b.outil = b.outil || ""; b.url = b.url || ""; b.imports = b.imports || []; b.mapping = b.mapping || null; return b; }
  const dernierImport = p => { const I = backlogDe(p).imports; return I[I.length - 1] || null; };

  // ─── Lecture CSV (séparateur auto, guillemets, retours à la ligne dans les cellules)
  function parseCSV(txt) {
    txt = txt.replace(/^﻿/, "");
    const l1 = txt.split(/\r?\n/)[0]; const d = [";", ",", "\t"].sort((a, b) => l1.split(b).length - l1.split(a).length)[0];
    const rows = []; let row = [], f = "", q = false;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true; else if (c === d) { row.push(f); f = ""; } else if (c === "\n") { row.push(f); rows.push(row); row = []; f = ""; } else if (c !== "\r") f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows.filter(r => r.some(x => x.trim()));
  }
  const MOIS_BL = { jan: 1, janv: 1, feb: 2, fev: 2, fevr: 2, mar: 3, mars: 3, apr: 4, avr: 4, may: 5, mai: 5, jun: 6, juin: 6, jul: 7, juil: 7, aug: 8, aou: 8, aout: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
  function parseDateBl(v, fmt = "jm") {
    v = String(v || "").trim(); if (!v) return "";
    const local = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (/^\d{12,13}$/.test(v)) return local(new Date(+v));
    let m = v.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = v.match(/^(\d{1,2})[\/\-\s.]+([A-Za-zÀ-ÿ.]+)[\/\-\s.]+(\d{2,4})/);
    if (m) { const k = normTxt(m[2]).replace(/\./g, ""); const mo = MOIS_BL[k] || MOIS_BL[k.slice(0, 4)] || MOIS_BL[k.slice(0, 3)]; if (mo) { let y = +m[3]; if (y < 100) y += 2000; return `${y}-${String(mo).padStart(2, "0")}-${m[1].padStart(2, "0")}`; } }
    m = v.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})/);
    if (m) { let a = +m[1], b = +m[2], y = +m[3]; if (y < 100) y += 2000; let [j, mo] = fmt === "mj" ? [b, a] : [a, b]; if (mo > 12) [j, mo] = [mo, j]; return `${y}-${String(mo).padStart(2, "0")}-${String(j).padStart(2, "0")}`; }
    // « Monday, January 13th 2025 », « Jan 13, 2025 »…
    m = v.match(/([A-Za-zÀ-ÿ]+)\.?\s+(\d{1,2})(?:st|nd|rd|th|er)?,?\s+(\d{4})/);
    if (m) { const k = normTxt(m[1]); const mo = MOIS_BL[k] || MOIS_BL[k.slice(0, 4)] || MOIS_BL[k.slice(0, 3)]; if (mo) return `${m[3]}-${String(mo).padStart(2, "0")}-${m[2].padStart(2, "0")}`; }
    const d = new Date(v.replace(/(\d+)(st|nd|rd|th)/, "$1")); return isNaN(d) ? "" : local(d);
  }
  function catStatut(s) {
    const x = normTxt(s);
    if (/(bloqu|block|imped|on hold|waiting|en attente)/.test(x)) return "bloque";
    if (/(a valider|en validation|in review|review|revue|recette|test|qa|progress|en cours|doing|develop|dev |realis|wip)/.test(x)) return "encours";
    if (/(done|termin|clos|closed|resolu|resolved|complete|livr|fini|valide|accepted|ferme)/.test(x)) return "fait";
    return "afaire";
  }
  function devinerColonnes(entetes) {
    const H = entetes.map(normTxt); const M = {};
    CHAMPS_BL.forEach(([k, , motifs]) => {
      let i = -1;
      for (const m of motifs) { i = H.findIndex(h => h === m); if (i >= 0) break; }
      if (i < 0) for (const m of motifs) { i = H.findIndex(h => h.includes(m)); if (i >= 0) break; }
      M[k] = i >= 0 ? entetes[i] : "";
    });
    return M;
  }
  // Valeur d'un champ pour une ligne (si plusieurs colonnes portent le même nom, comme « Sprint » dans Jira : la dernière non vide)
  function valeurCol(entetes, ligne, nom) {
    if (!nom) return ""; let v = "";
    entetes.forEach((h, i) => { const x = nettoyerVal(ligne[i]); if (h === nom && x) v = x; });
    return v;
  }
  // ClickUp : « [] », « [Prénom Nom] », « none »… ; Jira : valeurs vides
  function nettoyerVal(x) {
    let v = String(x ?? "").trim();
    if (/^\[.*\]$/.test(v)) v = v.slice(1, -1).split(",").map(t => t.trim().replace(/^["']|["']$/g, "")).filter(Boolean).join(", ");
    return /^(none|null|undefined|-|n\/a)$/i.test(v) ? "" : v;
  }
  function construireItems(rows, M) {
    const [entetes, ...L] = rows;
    return L.map(r => {
      const g = k => valeurCol(entetes, r, M.champs[k]);
      const st = g("st"); const pts = parseFloat(g("pts").replace(",", "."));
      return { k: g("k"), t: g("t"), type: g("type"), st, cat: M.statuts[st] || catStatut(st), prio: g("prio"), qui: g("qui"), pts: isFinite(pts) ? pts : null, sprint: g("sprint"), epic: g("epic"), cree: parseDateBl(g("cree"), M.dateFmt), resolu: parseDateBl(g("resolu"), M.dateFmt), ech: parseDateBl(g("ech"), M.dateFmt) };
    }).filter(x => x.t || x.k);
  }
  function totauxItems(items) {
    const T = { nb: items.length, pts: 0 }; Object.keys(CATS_BL).forEach(c => T[c] = { nb: 0, pts: 0 });
    items.forEach(x => { T.pts += x.pts || 0; T[x.cat].nb++; T[x.cat].pts += x.pts || 0; });
    return T;
  }

  // ─── Fenêtre d'import en deux étapes : fichier, puis correspondance des colonnes et des statuts
  function ouvrirImportBacklog() {
    const p = proj(); const b = backlogDe(p);
    const st = { rows: null, nom: "", date: today(), M: null };
    const etape1 = () => openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">📥 Importer le backlog</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">
        <p class="muted" style="margin:0">Exporte ton backlog en CSV depuis ${b.outil ? OUTILS_BL[b.outil] : "Jira, ClickUp ou Azure DevOps"}, puis choisis le fichier. Chaque import est une « photo » datée : les imports successifs tracent l'évolution.</p>
        <div class="aide-box">${b.outil === "clickup" ? "ClickUp : dans la liste ou la vue voulue, menu ⋯ › <b>Export</b> › CSV (cocher toutes les colonnes)." : b.outil === "azure" ? "Azure DevOps : Boards › Queries › une requête › <b>Export to CSV</b>." : "Jira : Filtres › recherche avancée (JQL) du projet › <b>Exporter</b> › Exporter Excel CSV (tous les champs)."}</div>
        <div class="field"><label>Fichier CSV</label><input type="file" id="blFile" accept=".csv,text/csv"></div>
        <div class="field"><label>… ou colle le contenu CSV</label><textarea id="blTxt" rows="4" placeholder="Issue key;Summary;Status;…"></textarea></div>
        <div class="field" style="max-width:220px"><label>Date de la photo</label><input type="date" id="blDate" value="${st.date}"></div>
      </div>
      <div class="modal-foot"><span></span><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="blSuite">Suivant →</button></div></div>`);
    const lire = txt => {
      const rows = parseCSV(txt); if (rows.length < 2) { toast("✋ Le fichier ne contient pas de lignes"); return; }
      st.rows = rows; st.date = $("#blDate").value || today();
      const auto = devinerColonnes(rows[0]);
      const prec = b.mapping; // on reprend les choix du dernier import si les colonnes existent toujours
      st.M = { champs: {}, statuts: { ...(prec?.statuts || {}) }, dateFmt: prec?.dateFmt || (b.outil === "clickup" ? "mj" : "jm") };
      CHAMPS_BL.forEach(([k]) => { st.M.champs[k] = prec?.champs?.[k] && rows[0].includes(prec.champs[k]) ? prec.champs[k] : auto[k]; });
      if (st.M.champs.resolu && /due|echeance|cible|target/.test(normTxt(st.M.champs.resolu))) { st.M.champs.ech = st.M.champs.ech || st.M.champs.resolu; st.M.champs.resolu = ""; }
      etape2();
    };
    const etape2 = () => {
      const [entetes] = st.rows; const items = construireItems(st.rows, st.M);
      const statuts = [...new Set(items.map(x => x.st).filter(Boolean))].sort();
      statuts.forEach(s => { if (!st.M.statuts[s]) st.M.statuts[s] = catStatut(s); });
      const opts = sel => `<option value="">—</option>${[...new Set(entetes)].map(h => `<option ${h === sel ? "selected" : ""}>${esc(h)}</option>`).join("")}`;
      openModal(`
        <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">📥 Vérifier la correspondance</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
        <div class="modal-body">
          <p class="muted" style="margin:0"><b>${items.length}</b> élément(s) lus dans ${esc(st.nom || "le texte collé")}. Les colonnes ont été reconnues automatiquement : corrige si besoin.</p>
          <div class="bl-map">${CHAMPS_BL.map(([k, lib]) => `<label><span>${lib}</span><select class="inp" data-blm="${k}">${opts(st.M.champs[k])}</select></label>`).join("")}
            <label><span>Format des dates</span><select class="inp" data-blm="dateFmt"><option value="jm" ${st.M.dateFmt === "jm" ? "selected" : ""}>jj/mm/aaaa</option><option value="mj" ${st.M.dateFmt === "mj" ? "selected" : ""}>mm/jj/aaaa (américain)</option></select></label></div>
          ${statuts.length ? `<div class="field"><label>Classement des statuts</label><div class="bl-stats">${statuts.map(s => `<label><span>${esc(s)} <span class="muted">(${items.filter(x => x.st === s).length})</span></span><select class="inp" data-bls="${esc(s)}">${Object.entries(CATS_BL).map(([c, [l]]) => `<option value="${c}" ${st.M.statuts[s] === c ? "selected" : ""}>${l}</option>`).join("")}</select></label>`).join("")}</div></div>` : `<div class="alert"><b>Ton export ne contient pas de colonne de statut</b>${st.M.champs.st ? " (la colonne choisie est vide)" : ""} : sans elle, tout sera compté « À faire ».<br>
            ${b.outil === "jira" ? "Dans Jira, exporte avec « Tous les champs »." : "Dans ClickUp, l'export ne reprend que les colonnes affichées : dans la vue Liste ou Tableau, ajoute les colonnes <b>Status</b> (et si possible <b>Date Closed</b>, <b>Date Created</b>, <b>Sprint Points</b>, <b>Sprints</b>) avec le bouton ＋ en bout d'en-tête, puis exporte à nouveau."}</div>`}
          <div class="field"><label>Aperçu</label><div class="bl-apercu"><table><thead><tr><th>Id</th><th>Titre</th><th>Statut</th><th>Assigné</th><th>Pts</th><th>Sprint</th><th>Échéance</th><th>Fini le</th></tr></thead><tbody>${items.slice(0, 5).map(x => `<tr><td>${esc(x.k)}</td><td>${esc(tronque(x.t, 40))}</td><td>${esc(x.st) || `<span class="muted">vide</span>`} → ${CATS_BL[x.cat][0]}</td><td>${esc(x.qui)}</td><td>${x.pts ?? ""}</td><td>${esc(tronque(x.sprint, 16))}</td><td>${x.ech || ""}</td><td>${x.resolu}</td></tr>`).join("")}</tbody></table></div></div>
        </div>
        <div class="modal-foot"><button class="btn ghost" id="blRetour">← Autre fichier</button><div class="row"><button class="btn ghost" data-act="close-modal">Annuler</button><button class="btn" id="blOk">Importer ${items.length} élément(s)</button></div></div>`);
      $$("#modal [data-blm]").forEach(s => s.onchange = () => { if (s.dataset.blm === "dateFmt") st.M.dateFmt = s.value; else st.M.champs[s.dataset.blm] = s.value; etape2(); });
      $$("#modal [data-bls]").forEach(s => s.onchange = () => { st.M.statuts[s.dataset.bls] = s.value; etape2(); });
      $("#blRetour").onclick = etape1Lier;
      $("#blOk").onclick = () => {
        const its = construireItems(st.rows, st.M);
        b.mapping = st.M;
        b.imports.push({ id: uid(), date: st.date, source: st.nom || "texte collé", totaux: totauxItems(its), items: its });
        b.imports.sort((x, y) => x.date.localeCompare(y.date));
        b.imports.slice(0, -2).forEach(x => delete x.items); // on garde le détail des 2 derniers imports
        save(); closeModal(); ui.module = "backlog"; render(); toast(`📥 ${its.length} élément(s) importé(s)`);
      };
    };
    const etape1Lier = () => {
      etape1();
      $("#blFile").onchange = e => { const f = e.target.files[0]; if (!f) return; st.nom = f.name; const rd = new FileReader(); rd.onload = () => lire(rd.result); rd.readAsText(f); };
      $("#blSuite").onclick = () => { const t = $("#blTxt").value.trim(); if (!t) { toast("✋ Choisis un fichier ou colle le contenu CSV"); return; } st.nom = ""; lire(t); };
    };
    etape1Lier();
  }

  // ─── Calculs du tableau de bord
  function analyseBacklog(p) {
    const I = dernierImport(p); if (!I?.items) return null;
    const items = I.items; const avecPts = items.some(x => x.pts);
    const u = ui.blUnite === "auto" ? (avecPts ? "pts" : "nb") : ui.blUnite === "pts" && !avecPts ? "nb" : ui.blUnite;
    const v = x => u === "pts" ? (x.pts || 0) : 1;
    const somme = L => L.reduce((n, x) => n + v(x), 0);
    const par = (cle, L = items) => { const m = new Map(); L.forEach(x => { const k = x[cle] || "(non renseigné)"; const o = m.get(k) || { nom: k, tot: 0, fait: 0, encours: 0, bloque: 0, afaire: 0, n: 0 }; o.tot += v(x); o[x.cat] += v(x); o.n++; m.set(k, o); }); return [...m.values()]; };
    const tot = somme(items), fait = somme(items.filter(x => x.cat === "fait"));
    // sprints, triés par numéro dans le nom
    const sprints = par("sprint").filter(s => s.nom !== "(non renseigné)").sort((a, b) => a.nom.localeCompare(b.nom, "fr", { numeric: true }));
    // sprint terminé = au moins un élément fini et plus rien en cours ni bloqué
    const finis = sprints.filter(s => s.fait > 0 && !s.encours && !s.bloque);
    const courant = sprints.find(s => s.encours || s.bloque) || null;
    const base = finis.slice(-3);
    const velocite = base.length ? base.reduce((n, s) => n + s.fait, 0) / base.length : 0;
    const reste = tot - fait;
    const dureeSprint = p.planning?.sprint?.duree || 2;
    const nbSprintsRestants = velocite ? Math.ceil(reste / velocite) : null;
    const dateFinEstimee = nbSprintsRestants != null ? addJ(today(), nbSprintsRestants * dureeSprint * 7) : null;
    const mep = p.planning?.jalons?.find(j => /production|mep|livraison/i.test(j.nom) && j.date)?.date || p.dateFin || null;
    // évolution depuis l'import précédent
    const prec = backlogDe(p).imports.slice(-2, -1)[0];
    let evol = null;
    if (prec?.items) {
      const P = new Map(prec.items.map(x => [x.k || x.t, x]));
      const C = new Map(items.map(x => [x.k || x.t, x]));
      evol = { date: prec.date, nouveaux: items.filter(x => !P.has(x.k || x.t)), termines: items.filter(x => x.cat === "fait" && P.get(x.k || x.t)?.cat !== "fait" && P.has(x.k || x.t)), retires: prec.items.filter(x => !C.has(x.k || x.t)) };
    }
    return { I, items, u, v, tot, fait, reste, pct: tot ? fait / tot : 0, parCat: Object.fromEntries(Object.keys(CATS_BL).map(c => [c, somme(items.filter(x => x.cat === c))])),
      types: par("type").sort((a, b) => b.tot - a.tot), qui: par("qui", items.filter(x => x.cat !== "fait")).sort((a, b) => b.tot - a.tot), epics: par("epic").sort((a, b) => b.tot - a.tot),
      retards: items.filter(x => x.cat !== "fait" && x.ech && x.ech < today()).sort((a, b) => a.ech.localeCompare(b.ech)),
      aVenir: items.filter(x => x.cat !== "fait" && x.ech && x.ech >= today()).sort((a, b) => a.ech.localeCompare(b.ech)),
      avecEch: items.some(x => x.ech), sansStatut: !items.some(x => x.st),
      sprints, velocite, courant, nbSprintsRestants, dateFinEstimee, mep, nonEstimes: avecPts ? items.filter(x => x.pts == null && x.cat !== "fait").length : 0, bloques: items.filter(x => x.cat === "bloque"), evol, avecPts };
  }
  const fmtU = (A, n) => `${new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(n)} ${A.u === "pts" ? "pts" : "élément" + (n > 1 ? "s" : "")}`;

  function barreStatuts(A) {
    return `<div class="bl-stack">${Object.entries(CATS_BL).map(([c, [l, col]]) => A.parCat[c] ? `<div style="flex:${A.parCat[c]};background:${col}" title="${l} : ${fmtU(A, A.parCat[c])}">${A.tot && A.parCat[c] / A.tot > 0.08 ? `${l} ${Math.round(A.parCat[c] / A.tot * 100)} %` : ""}</div>` : "").join("")}</div>
      <div class="cp-legend" style="margin:6px 0 0">${Object.entries(CATS_BL).map(([c, [l, col]]) => `<span><i style="background:${col}"></i>${l} : ${fmtU(A, A.parCat[c])}</span>`).join("")}</div>`;
  }
  function barresGroupes(A, L, max = 8) {
    const m = Math.max(1, ...L.map(x => x.tot));
    return L.slice(0, max).map(x => `<div class="bl-row"><span title="${esc(x.nom)}">${esc(tronque(x.nom, 30))}</span><div class="bl-track">${Object.entries(CATS_BL).map(([c, [l, col]]) => x[c] ? `<div style="width:${x[c] / m * 100}%;background:${col}" title="${l} : ${fmtU(A, x[c])}"></div>` : "").join("")}</div><b>${new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 }).format(x.tot)}</b></div>`).join("") + (L.length > max ? `<div class="muted" style="font-size:.78rem">… et ${L.length - max} autre(s)</div>` : "");
  }
  function graphVelocite(A, W = 460, H = 190) {
    const S = A.sprints.slice(-10); if (!S.length) return `<p class="muted" style="margin:0">Pas de colonne « Sprint » dans l'import.</p>`;
    const max = Math.max(1, ...S.map(s => s.tot)) * 1.1; const L = 36, R = W - 8, B = H - 34; const bw = (R - L) / S.length;
    const y = v => 8 + (1 - v / max) * (B - 8);
    let svg = [0, .5, 1].map(f => `<line x1="${L}" y1="${y(max * f)}" x2="${R}" y2="${y(max * f)}" class="hf-grid"/><text x="${L - 5}" y="${y(max * f) + 4}" text-anchor="end" class="hf-t s">${Math.round(max * f)}</text>`).join("");
    S.forEach((s, i) => { const x0 = L + i * bw + bw * 0.18, w = bw * 0.64;
      svg += `<rect x="${x0}" y="${y(s.tot)}" width="${w}" height="${B - y(s.tot)}" rx="3" class="bl-v-tot"><title>${esc(s.nom)} : ${fmtU(A, s.tot)} au total</title></rect>
        <rect x="${x0}" y="${y(s.fait)}" width="${w}" height="${B - y(s.fait)}" rx="3" class="bl-v-fait ${s.encours || s.bloque ? "cour" : ""}"><title>${esc(s.nom)} : ${fmtU(A, s.fait)} terminés</title></rect>
        <text x="${x0 + w / 2}" y="${H - 18}" text-anchor="middle" class="hf-t s">${esc(tronque(s.nom.replace(/^.*?(\d+)\s*$/, "S$1"), 9))}</text>`; });
    if (A.velocite) svg += `<line x1="${L}" y1="${y(A.velocite)}" x2="${R}" y2="${y(A.velocite)}" class="bl-v-moy"/><text x="${R}" y="${y(A.velocite) - 5}" text-anchor="end" class="hf-t s">vélocité moyenne ${Math.round(A.velocite * 10) / 10}</text>`;
    return `<svg class="hfrise" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Vélocité par sprint">${svg}</svg>`;
  }
  // Courbe cumulée : éléments créés (périmètre) et terminés, à partir des dates de l'export, sinon des imports successifs
  function graphCumul(p, A, W = 560, H = 210) {
    let pts = [];
    const dates = A.items.map(x => x.cree).filter(Boolean).sort();
    if (dates.length > A.items.length * 0.6) {
      let d0 = dates[0], fin = today(); const pas = diffJ(d0, fin) > 180 ? 14 : 7;
      for (let d = d0; d <= fin; d = addJ(d, pas)) pts.push({ d, scope: A.items.filter(x => x.cree && x.cree <= d).reduce((n, x) => n + A.v(x), 0), fait: A.items.filter(x => x.cat === "fait" && x.resolu && x.resolu <= d).reduce((n, x) => n + A.v(x), 0) });
      pts.push({ d: fin, scope: A.tot, fait: A.fait });
    } else {
      pts = backlogDe(p).imports.map(i => ({ d: i.date, scope: A.u === "pts" ? i.totaux.pts : i.totaux.nb, fait: A.u === "pts" ? i.totaux.fait.pts : i.totaux.fait.nb }));
    }
    if (pts.length < 2) return `<p class="aide-i muted" style="margin:0">La courbe apparaîtra avec les dates de création / fin dans l'export, ou à partir de deux imports.</p>`;
    const max = Math.max(1, ...pts.map(q => q.scope)) * 1.08; const L = 40, R = W - 10, B = H - 24;
    const x = echelle(pts[0].d, pts[pts.length - 1].d, L, R); const y = v => 8 + (1 - v / max) * (B - 8);
    let svg = [0, .5, 1].map(f => `<line x1="${L}" y1="${y(max * f)}" x2="${R}" y2="${y(max * f)}" class="hf-grid"/><text x="${L - 5}" y="${y(max * f) + 4}" text-anchor="end" class="hf-t s">${Math.round(max * f)}</text>`).join("");
    let mois = ""; for (let m = pts[0].d.slice(0, 7), i = 0; m <= pts[pts.length - 1].d.slice(0, 7); m = moisSuivant(m), i++) { const dd = m + "-01"; if (dd >= pts[0].d) mois += `<text x="${x(dd)}" y="${H - 6}" text-anchor="middle" class="hf-mois">${nomMoisCourt(m)}</text>`; }
    const aire = `M${x(pts[0].d)},${B} ` + pts.map(q => `L${x(q.d)},${y(q.fait)}`).join(" ") + ` L${x(pts[pts.length - 1].d)},${B} Z`;
    svg += mois + `<path d="${aire}" class="bl-c-aire"/><polyline points="${pts.map(q => `${x(q.d)},${y(q.scope)}`).join(" ")}" class="bl-c-scope"/><polyline points="${pts.map(q => `${x(q.d)},${y(q.fait)}`).join(" ")}" class="bl-c-fait"/>`;
    return `<svg class="hfrise" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Courbe cumulée du backlog">${svg}</svg>
      <div class="cp-legend" style="margin:4px 0 0"><span><i style="background:#98a2b3;border-radius:0;height:2px"></i>Périmètre (créés)</span><span><i style="background:#1c2434"></i>Terminés</span></div>`;
  }
  function tuilesBacklog(p, A) {
    const retard = A.dateFinEstimee && A.mep && A.dateFinEstimee > A.mep;
    return `<div class="hf-tiles">
      <div><span>📦 Backlog</span><b>${fmtU(A, A.tot)}</b><small>${A.items.length} élément(s)${A.nonEstimes ? ` · ${A.nonEstimes} non estimé(s)` : ""}</small></div>
      <div><span>✅ Terminé</span><b>${Math.round(A.pct * 100)} %</b><small>${fmtU(A, A.fait)}</small></div>
      <div><span>🔄 En cours</span><b>${fmtU(A, A.parCat.encours)}</b><small>${A.bloques.length ? `<span class="txt-danger">${A.bloques.length} bloqué(s)</span>` : "aucun blocage"}</small></div>
      ${A.avecEch ? `<div class="${A.retards.length ? "danger" : ""}"><span>⏰ En retard</span><b>${A.retards.length}</b><small>échéance dépassée, non terminé${A.aVenir.length ? ` · ${A.aVenir.length} à venir` : ""}</small></div>` : ""}
      <div><span>🏃 Vélocité</span><b>${A.velocite ? Math.round(A.velocite * 10) / 10 : "—"}</b><small>${A.velocite ? `${A.u === "pts" ? "pts" : "éléments"} / sprint (3 derniers)` : "pas assez de sprints"}</small></div>
      <div class="${retard ? "warn" : ""}"><span>🎯 Fin estimée</span><b>${A.dateFinEstimee ? fmtDate(A.dateFinEstimee) : "—"}</b><small>${A.nbSprintsRestants != null ? `${A.nbSprintsRestants} sprint(s) restant(s)` : ""}${A.mep ? ` · cible ${fmtJM(A.mep)}` : ""}${retard ? ` · <span class="txt-danger">+${diffJ(A.mep, A.dateFinEstimee)} j</span>` : ""}</small></div>
    </div>`;
  }

  function vueBacklog() {
    const p = proj(); const b = backlogDe(p); const A = analyseBacklog(p);
    const lien = b.url ? `<a class="btn ghost small" href="${esc(b.url)}" target="_blank" rel="noopener">↗ Ouvrir dans ${OUTILS_BL[b.outil] || "l'outil"}</a>` : `<span class="link" data-act="module" data-id="identite">Renseigner le lien vers Jira / ClickUp</span>`;
    if (!A) return `
      <div class="toolbar"><h2 style="margin:0">📈 Analyse du backlog</h2><span class="spacer"></span>${lien}<button class="btn ghost small" data-act="bl-type" title="Un backlog type à importer dans ClickUp ou Jira">🧱 Backlog de démarrage</button></div>
      <div class="empty" style="max-width:680px;margin:0 auto"><span class="big">📥</span><h3>Importe ton backlog pour voir le tableau de bord</h3>
        <p class="muted">Exporte le backlog en CSV depuis ${b.outil ? OUTILS_BL[b.outil] : "Jira, ClickUp ou Azure DevOps"} et importe-le ici. L'outil reconnaît les colonnes (statut, points, sprint, epic, dates…) ; tu pourras corriger la correspondance.</p>
        <button class="btn" data-act="bl-import">📥 Importer un export CSV</button></div>`;
    const W = largeurDispo(); const demi = Math.round(Math.min(620, (W - 80) / 2));
    const seg = ["pts", "nb"].map(u => `<button class="${A.u === u ? "on" : ""}" data-act="bl-unite" data-id="${u}" ${u === "pts" && !A.avecPts ? "disabled" : ""}>${u === "pts" ? "Points" : "Nombre"}</button>`).join("");
    return `
      <div class="toolbar cp-tools"><h2 style="margin:0">📈 Analyse du backlog</h2><span class="muted">photo du ${fmtDate(A.I.date)} · ${esc(A.I.source)}</span>
        <div class="seg2" style="width:auto">${seg}</div><span class="spacer"></span>${lien}
        <button class="btn ghost small" data-act="bl-type" title="Un backlog type à importer dans ClickUp ou Jira">🧱 Backlog de démarrage</button>
        <button class="btn ghost small" data-act="bl-historique">🗂️ Imports (${b.imports.length})</button>
        <button class="btn ghost small" data-act="bl-import">📥 Nouvel import</button><button class="btn small" data-act="capture">⛶ Mode capture</button></div>
      <button class="btn ghost small cp-exit" data-act="quit-capture">✕ Quitter le mode capture (Échap)</button>
      <div class="copil hslide">
        <div class="cp-head"><div class="project-emoji" style="width:44px;height:44px;font-size:1.5rem" data-mono="${esc(monoProjet(p))}">${esc(p.emoji)}</div><div><div class="cp-proj">${esc(p.nom)} — Backlog</div><div class="muted">Photo du ${fmtDate(A.I.date)}${b.outil ? ` · ${OUTILS_BL[b.outil]}` : ""} · en ${A.u === "pts" ? "points" : "nombre d'éléments"}</div></div></div>
        ${tuilesBacklog(p, A)}
        <h3>Répartition par statut</h3>${barreStatuts(A)}
        <div class="bl-grid">
          <section><h3>🏃 Vélocité par sprint</h3>${graphe(w => graphVelocite(A, w), demi)}<div class="cp-legend" style="margin:4px 0 0"><span><i style="background:#e4e7ec"></i>Engagé dans le sprint</span><span><i style="background:#1c2434"></i>Terminé</span><span><i style="background:#2e7d5b"></i>Terminé (sprint en cours)</span></div></section>
          <section><h3>📈 Courbe cumulée</h3>${graphCumul(p, A, demi)}</section>
          <section><h3>🧩 Avancement par epic</h3>${barresGroupes(A, A.epics)}</section>
          <section><h3>🏷️ Par type</h3>${barresGroupes(A, A.types)}<h3 style="margin-top:14px">👤 Reste à faire par personne</h3>${barresGroupes(A, A.qui, 6)}</section>
        </div>
        ${A.evol ? `<div class="bl-evol"><b>Depuis la photo du ${fmtDate(A.evol.date)} :</b> <span class="pill ok">✅ ${A.evol.termines.length} terminé(s)</span> <span class="pill soft">➕ ${A.evol.nouveaux.length} nouveau(x)</span> <span class="pill soft">➖ ${A.evol.retires.length} retiré(s)</span>
          ${A.evol.nouveaux.length ? `<div class="muted" style="font-size:.8rem;margin-top:4px">Nouveaux : ${A.evol.nouveaux.slice(0, 6).map(x => esc(x.k || tronque(x.t, 30))).join(", ")}${A.evol.nouveaux.length > 6 ? "…" : ""}</div>` : ""}</div>` : ""}
        ${A.sansStatut ? `<div class="alert" style="margin-top:14px">Cet import n'a pas de statut : tout est compté « À faire ». Ajoute la colonne Status dans ${OUTILS_BL[backlogDe(p).outil] || "ton outil"} avant d'exporter.</div>` : ""}
        ${A.avecEch && (A.retards.length || A.aVenir.length) ? `<div class="bl-grid" style="margin-top:14px">
          <section><h3>⏰ En retard (${A.retards.length})</h3>${A.retards.slice(0, 8).map(x => `<div class="kv"><span>${esc(tronque(x.t, 60))}${x.type ? ` <span class="pill soft">${esc(x.type)}</span>` : ""}</span><span class="txt-danger" style="white-space:nowrap">${fmtJM(x.ech)} · ${diffJ(x.ech, today())} j</span></div>`).join("") || `<p class="muted">Aucun retard.</p>`}${A.retards.length > 8 ? `<div class="muted" style="font-size:.78rem">… et ${A.retards.length - 8} autre(s)</div>` : ""}</section>
          <section><h3>📅 ${window.I18N?.t("dashboard.upcomingDeadlines") || "Prochaines échéances"}</h3>${A.aVenir.slice(0, 8).map(x => `<div class="kv"><span>${esc(tronque(x.t, 60))}${x.type ? ` <span class="pill soft">${esc(x.type)}</span>` : ""}</span><span class="muted" style="white-space:nowrap">${fmtJM(x.ech)}</span></div>`).join("") || `<p class="muted">Aucune échéance à venir.</p>`}</section>
        </div>` : ""}
        ${A.bloques.length ? `<div class="bl-bloques"><h3>⛔ Éléments bloqués (${A.bloques.length})</h3>${A.bloques.slice(0, 8).map(x => `<div class="kv"><span>${x.k ? `<b>${esc(x.k)}</b> · ` : ""}${esc(tronque(x.t, 80))}</span><span class="muted">${esc(x.qui || "non assigné")}</span></div>`).join("")}</div>` : ""}
      </div>
      <p class="muted cp-tools" style="font-size:.82rem;margin-top:10px">La vélocité est la moyenne des 3 derniers sprints terminés ; la fin estimée divise le reste à faire par cette vélocité (sprints de ${p.planning?.sprint?.duree || 2} semaines). Pour mettre à jour, refais un export et un nouvel import.</p>`;
  }

  function ouvrirHistoriqueBacklog() {
    const p = proj(); const b = backlogDe(p);
    openModal(`
      <div class="modal-head" style="--c:var(--primary)"><div class="row"><h2 style="margin:0">🗂️ Imports du backlog</h2><span class="spacer"></span><button class="btn light icon" data-act="close-modal" aria-label="Fermer">✕</button></div></div>
      <div class="modal-body">${b.imports.slice().reverse().map(i => `<div class="kv"><span><b>${fmtDate(i.date)}</b> · ${esc(i.source)}<div class="muted" style="font-size:.8rem">${i.totaux.nb} élément(s) · ${i.totaux.pts} pts · ${i.totaux.fait.nb} terminé(s)</div></span><button class="x-btn" data-act="bl-suppr-import" data-id="${i.id}" title="Supprimer cet import">✕</button></div>`).join("") || `<p class="muted">Aucun import.</p>`}
        <p class="aide">Le détail des éléments est conservé pour les deux derniers imports ; les plus anciens gardent leurs totaux pour la courbe.</p></div>`);
  }

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !el.dataset.act.startsWith("bl-")) return;
    const p = proj(); if (!p) return; const b = backlogDe(p); const { act, id } = el.dataset;
    if (act === "bl-import") ouvrirImportBacklog();
    if (act === "bl-unite") { ui.blUnite = id; render(); }
    if (act === "bl-historique") ouvrirHistoriqueBacklog();
    if (act === "bl-suppr-import") { if (!confirm("Supprimer cet import ?")) return; b.imports = b.imports.filter(i => i.id !== id); save(); closeModal(); render(); toast("🗑️ Import supprimé"); }
  });
  document.addEventListener("change", e => {
    const k = e.target.dataset?.blf; if (!k) return;
    const b = backlogDe(proj()); b[k] = e.target.value.trim(); save(); render();
  });

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Impression d'une page (flash report, CR de RETEX…)
  // ═══════════════════════════════════════════════════════════════
  function imprimerHTML(titre, html) {
    const w = window.open("", "_blank");
    if (!w) { toast("Autorise les fenêtres pop-up pour imprimer"); return; }
    w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(titre)}</title>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="${location.origin}/style.css">
      <style>body{background:#fff;padding:20px} .cp-tools,.x-btn,.lock{display:none!important} .copil{border:none;box-shadow:none} @page{size:A4;margin:12mm}</style></head>
      <body>${html}<script>window.onload=()=>setTimeout(()=>window.print(),400)<\/script></body></html>`);
    w.document.close();
  }

  // ═══════════════════════════════════════════════════════════════
  // ═══════════════ Flash report hebdomadaire (sous-onglet de la vue d'ensemble)
  // ═══════════════════════════════════════════════════════════════
  Object.assign(ui, { vueCk: "synthese", flashSemaine: null, docFiltre: "tous", retexVue: "atelier", retexCat: "toutes", retexQ: "" });
  const VUES_CK = [{ id: "synthese", nom: "Synthèse", emoji: "🧭" }, { id: "sante", nom: "Bilan de santé", emoji: "🩺" }, { id: "flash", nom: "Flash report", emoji: "📰" }, { id: "journal", nom: "Journal de bord", emoji: "📓" }, { id: "tendances", nom: "Tendances", emoji: "📈" }];
  // ═══════════════════════════════════════════════════════════════
