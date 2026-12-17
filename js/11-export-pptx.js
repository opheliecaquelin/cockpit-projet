// Cockpit Projet · 11-export-pptx.js : export des diapos du copil en fichier PowerPoint (.pptx) modifiable.
// Les fichiers js/ se chargent dans l'ordre (voir index.html) et partagent leurs déclarations.
"use strict";

  // ═══════════════ Export PowerPoint du copil
  // Chaque diapo affichée par l'appli est relue (titres, listes, tableaux, tuiles, matrice) et recréée en objets
  // PowerPoint modifiables ; les graphiques (frise, météo, vélocité…) deviennent des images. Aucune bibliothèque :
  // le fichier est une archive OOXML écrite par ecrireZip().
  const PX_EMU = 12700; // 1 pt = 12 700 EMU
  const PPT_W = 12192000, PPT_H = 6858000; // 16:9 (33,867 × 19,05 cm)
  const PPT_COUL = { texte: "16283A", gris: "6B7280", trait: "D5DCE4", tete: "E8EEF5", tuile: "F3F6FA", accent: "2F5D8A",
    faible: "DDF1E4", modere: "FFF1CC", eleve: "FCDCC5", critique: "F6C9C9" };
  const NS_PPT = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  const xe = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");

  // ─── 1. Lire une diapo affichée : une liste de blocs (paragraphe, titre, liste, tableau, tuiles, image, colonnes)
  const pptTexte = el => {
    if (el.nodeType === 3) return el.textContent;
    if (el.nodeType !== 1 || ["TITLE", "SCRIPT", "STYLE", "BUTTON", "INPUT"].includes(el.tagName)) return "";
    if (el.tagName === "BR") return "\n";
    const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") return "";
    return [...el.childNodes].map(pptTexte).join(el.tagName === "TR" ? " · " : " ");
  };
  const pptNet = s => String(s || "").replace(/[ \t ]+/g, " ").replace(/ *\n */g, "\n").replace(/\s+([,.)])/g, "$1").replace(/\(\s+/g, "(").trim();
  const STRUCT = "table, ul, ol, svg, h3, h4, p, .slide-2col, .hf-tiles, .mini-kpis, .mini-matrix, .meteo-axes, .cp-legend, .kv, .slide-risk";
  function pptMatrice(el) {
    const L = []; let ligne = null;
    [...el.children].forEach(c => {
      if (c.classList.contains("mm-axis")) { ligne = [{ t: c.textContent.trim(), fond: "" }]; L.push(ligne); return; }
      if (c.classList.contains("mm-cell")) {
        const niv = ["critique", "eleve", "modere", "faible"].find(n => c.classList.contains(n)) || "";
        const t = [...c.querySelectorAll(".mm-dot")].map(d => "R" + d.textContent.trim()).join(" ");
        (ligne || (ligne = [], L.push(ligne), ligne)).push({ t, fond: niv }); return;
      }
      const t = pptNet(pptTexte(c)); if (t) { ligne = null; L.push([{ t: "", fond: "" }, ...t.split(/\s+/).map(x => ({ t: x, fond: "" }))]); }
    });
    const n = Math.max(...L.map(l => l.length)); L.forEach(l => { while (l.length < n) l.push({ t: "", fond: "" }); });
    return { t: "table", lignes: L.map(l => l.map(c => c.t)), fonds: L.map(l => l.map(c => c.fond)), tete: false, matrice: true };
  }
  function pptBlocs(el) {
    const out = [];
    const para = (t, o = {}) => { t = pptNet(t); if (t) out.push({ t: "p", txt: t, ...o }); };
    [...el.children].forEach(c => {
      const cs = getComputedStyle(c); if (cs.display === "none" || c.matches(".slide-titre, .slide-foot, .cp-tools, .cp-exit, .deck-nav, .sr-only")) return;
      if (c.matches(".slide-2col")) { const cols = [...c.children].map(pptBlocs).filter(b => b.length); if (cols.length) out.push({ t: "cols", cols }); return; }
      if (c.matches(".mini-matrix")) { out.push(pptMatrice(c)); return; }
      if (c.matches(".hf-tiles, .mini-kpis, .meteo-axes")) {
        const T = [...c.children].map(d => { const b = d.querySelector("b"); const parts = [...d.children].filter(x => x !== b).map(x => pptNet(pptTexte(x))).filter(Boolean);
          return { val: pptNet(b ? pptTexte(b) : ""), lib: parts[0] || "", det: parts.slice(1).join(" · ") }; }).filter(x => x.val || x.lib);
        if (T.length) out.push({ t: "tuiles", T }); return;
      }
      if (c.tagName === "TABLE") {
        const rows = [...c.rows].filter(r => getComputedStyle(r).display !== "none");
        const lignes = rows.map(r => [...r.cells].map(td => pptNet(pptTexte(td))));
        const n = Math.max(0, ...lignes.map(l => l.length)); lignes.forEach(l => { while (l.length < n) l.push(""); });
        if (lignes.length && n) out.push({ t: "table", lignes, tete: !!c.tHead }); return;
      }
      if (c.tagName === "UL" || c.tagName === "OL") { const items = [...c.children].map(li => pptNet(pptTexte(li))).filter(Boolean); if (items.length) out.push({ t: "liste", items, num: c.tagName === "OL" }); return; }
      if (c.tagName === "svg" || c.tagName === "SVG") { const r = c.getBoundingClientRect(); if (r.width > 120 && r.height > 30) out.push({ t: "img", svg: c }); return; }
      if (c.tagName === "H3" || c.tagName === "H4") { para(pptTexte(c), { titre: true }); return; }
      if (c.matches(".cp-legend")) { para([...c.children].map(x => pptNet(pptTexte(x))).filter(Boolean).join("   ·   "), { petit: true }); return; }
      if (c.querySelector(STRUCT) && !c.matches(".kv, .slide-risk, p")) { out.push(...pptBlocs(c)); return; }
      para(pptTexte(c), { fort: c.tagName === "B" || c.tagName === "STRONG" || c.matches(".cover-nom, .gng-reco") });
    });
    return out;
  }

  // ─── 2. Graphique SVG → image PNG (styles recopiés dans l'image, fond blanc)
  async function pptSvgPng(svg) {
    const rc = svg.getBoundingClientRect(); const W = Math.max(1, Math.ceil(rc.width)), H = Math.max(1, Math.ceil(rc.height));
    const clone = svg.cloneNode(true); const src = [svg, ...svg.querySelectorAll("*")], dst = [clone, ...clone.querySelectorAll("*")];
    const PROPS = ["fill", "fill-opacity", "stroke", "stroke-width", "stroke-dasharray", "stroke-opacity", "stroke-linecap", "stroke-linejoin", "opacity", "font-family", "font-size", "font-weight", "font-style", "text-anchor", "dominant-baseline", "visibility", "display", "color"];
    src.forEach((e, i) => { const cs = getComputedStyle(e); dst[i].setAttribute("style", PROPS.map(k => `${k}:${cs.getPropertyValue(k)}`).join(";")); });
    clone.querySelectorAll("title").forEach(t => t.parentNode.removeChild(t));
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg"); clone.setAttribute("width", W); clone.setAttribute("height", H);
    if (!clone.getAttribute("viewBox")) clone.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const img = new Image();
    await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(clone)); });
    const k = 2, c = document.createElement("canvas"); c.width = W * k; c.height = H * k;
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, "image/png"));
    return { data: new Uint8Array(await blob.arrayBuffer()), W, H };
  }

  // ─── 3. Mise en page : hauteur de chaque bloc pour une échelle donnée, puis placement
  const lignesPour = (txt, sz, largeurEmu) => { const parCh = Math.max(8, Math.floor(largeurEmu / PX_EMU / (sz * 0.52))); return String(txt).split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(l.length / parCh)), 0); };
  const SZ = { p: 14, titre: 16, petit: 10, liste: 14, table: 11, tuile: 20 };
  function largeursCols(lignes, largeur) {
    const n = lignes[0].length; const m = Array.from({ length: n }, (_, j) => Math.min(60, Math.max(9, ...lignes.map(l => (l[j] || "").length))));
    const tot = m.reduce((a, b) => a + b, 0); return m.map(x => Math.round(largeur * x / tot));
  }
  function hauteurBloc(b, l, s) {
    const pt = v => v * PX_EMU;
    switch (b.t) {
      case "p": { const sz = (b.titre ? SZ.titre : b.petit ? SZ.petit : SZ.p) * s; return pt(lignesPour(b.txt, sz, l) * sz * 1.25 + (b.titre ? 8 : 6) * s); }
      case "liste": { const sz = SZ.liste * s; return pt(b.items.reduce((n, it) => n + lignesPour(it, sz, l - 300000) * sz * 1.25 + 4 * s, 0) + 4 * s); }
      case "table": { const sz = SZ.table * s; const W = largeursCols(b.lignes, l); return pt(b.lignes.reduce((n, r) => n + Math.max(...r.map((c, j) => lignesPour(c || " ", sz, W[j] - 180000))) * sz * 1.2 + 9 * s, 0) + 6 * s); }
      case "tuiles": { const par = Math.min(b.T.length, Math.max(1, Math.floor(l / 1900000))); return pt(Math.ceil(b.T.length / par) * (SZ.tuile * 2.9 + 10) * s); }
      case "img": return Math.min(l * b.H / b.W, PPT_H * 0.62) * (s < 1 ? s : 1) + pt(8 * s);
      case "cols": { const n = b.cols.length, g = 300000, lc = (l - g * (n - 1)) / n; return Math.max(...b.cols.map(c => c.reduce((h, x) => h + hauteurBloc(x, lc, s), 0))); }
    }
    return 0;
  }

  // ─── 4. Objets PowerPoint
  function pptRuns(txt, sz, o = {}) {
    return String(txt).split("\n").map(l => `<a:p>${o.pPr || ""}<a:r><a:rPr lang="fr-FR" sz="${Math.round(sz * 100)}"${o.b ? ' b="1"' : ""} dirty="0"><a:solidFill><a:srgbClr val="${o.c || PPT_COUL.texte}"/></a:solidFill><a:latin typeface="Calibri"/><a:cs typeface="Calibri"/></a:rPr><a:t>${xe(l)}</a:t></a:r></a:p>`).join("");
  }
  const pptXfrm = (x, y, w, h) => `<a:xfrm><a:off x="${Math.round(x)}" y="${Math.round(y)}"/><a:ext cx="${Math.max(1, Math.round(w))}" cy="${Math.max(1, Math.round(h))}"/></a:xfrm>`;
  function pptZone(id, x, y, w, h, corps, o = {}) {
    return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${o.nom || "Texte " + id}"/><p:cNvSpPr${o.forme ? "" : ' txBox="1"'}/><p:nvPr/></p:nvSpPr><p:spPr>${pptXfrm(x, y, w, h)}<a:prstGeom prst="${o.forme || "rect"}"><a:avLst/></a:prstGeom>${o.fond ? `<a:solidFill><a:srgbClr val="${o.fond}"/></a:solidFill>` : "<a:noFill/>"}<a:ln><a:noFill/></a:ln></p:spPr>`
      + `<p:txBody><a:bodyPr wrap="square" lIns="${o.ins ?? 0}" tIns="${o.ins ?? 0}" rIns="${o.ins ?? 0}" bIns="${o.ins ?? 0}" anchor="${o.ancre || "t"}"><a:noAutofit/></a:bodyPr><a:lstStyle/>${corps}</p:txBody></p:sp>`;
  }
  function pptTableau(id, x, y, l, b, s) {
    const sz = SZ.table * s; const W = largeursCols(b.lignes, l); const ln = `<a:lnB w="6350"><a:solidFill><a:srgbClr val="${PPT_COUL.trait}"/></a:solidFill></a:lnB>`;
    const lignes = b.lignes.map((r, i) => {
      const h = Math.round((Math.max(...r.map((c, j) => lignesPour(c || " ", sz, W[j] - 180000))) * sz * 1.2 + 9 * s) * PX_EMU);
      const tete = b.tete && i === 0;
      return `<a:tr h="${h}">${r.map((c, j) => { const fond = b.fonds?.[i]?.[j] ? PPT_COUL[b.fonds[i][j]] : tete ? PPT_COUL.tete : "";
        return `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/>${c ? pptRuns(c, sz, { b: tete || (b.matrice && j === 0), pPr: b.matrice ? '<a:pPr algn="ctr"/>' : "" }) : `<a:p><a:endParaRPr lang="fr-FR" sz="${Math.round(sz * 100)}"/></a:p>`}</a:txBody><a:tcPr marL="${Math.round(60000 * s)}" marR="${Math.round(60000 * s)}" marT="${Math.round(40000 * s)}" marB="${Math.round(40000 * s)}" anchor="ctr">${b.matrice ? "" : ln}${fond ? `<a:solidFill><a:srgbClr val="${fond}"/></a:solidFill>` : "<a:noFill/>"}</a:tcPr></a:tc>`; }).join("")}</a:tr>`;
    }).join("");
    const H = b.lignes.length * 300000;
    return `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${id}" name="Tableau ${id}"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="${Math.round(x)}" y="${Math.round(y)}"/><a:ext cx="${Math.round(l)}" cy="${H}"/></p:xfrm>`
      + `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="${b.tete ? 1 : 0}" bandRow="0"/><a:tblGrid>${W.map(w => `<a:gridCol w="${w}"/>`).join("")}</a:tblGrid>${lignes}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>`;
  }

  // place les blocs dans le rectangle (x, y, l) ; renvoie le XML des formes
  function pptPlacer(blocs, x, y, l, s, ctx) {
    let xml = "";
    blocs.forEach(b => {
      const h = hauteurBloc(b, l, s);
      if (b.t === "p") { const sz = (b.titre ? SZ.titre : b.petit ? SZ.petit : SZ.p) * s; xml += pptZone(ctx.id++, x, y, l, h, pptRuns(b.txt, sz, { b: b.titre || b.fort, c: b.petit ? PPT_COUL.gris : b.titre ? PPT_COUL.accent : PPT_COUL.texte })); }
      else if (b.t === "liste") { const sz = SZ.liste * s;
        const corps = b.items.map(it => `<a:p><a:pPr marL="${Math.round(285750 * s)}" indent="${-Math.round(285750 * s)}"><a:spcAft><a:spcPts val="${Math.round(400 * s)}"/></a:spcAft>${b.num ? '<a:buFont typeface="+mj-lt"/><a:buAutoNum type="arabicPeriod"/>' : '<a:buFont typeface="Arial"/><a:buChar char="•"/>'}</a:pPr>${pptRuns(it, sz).replace(/^<a:p>|<\/a:p>$/g, "").replace(/<\/a:p><a:p>/g, "<a:br/>")}</a:p>`).join("");
        xml += pptZone(ctx.id++, x, y, l, h, corps); }
      else if (b.t === "table") xml += pptTableau(ctx.id++, x, y, l, b, s);
      else if (b.t === "tuiles") {
        const par = Math.min(b.T.length, Math.max(1, Math.floor(l / 1900000))); const g = 150000; const tw = (l - g * (par - 1)) / par; const th = (SZ.tuile * 2.9) * s * PX_EMU;
        b.T.forEach((t, i) => { const tx = x + (i % par) * (tw + g), ty = y + Math.floor(i / par) * (th + 10 * s * PX_EMU);
          const corps = (t.lib ? pptRuns(t.lib, 11 * s, { c: PPT_COUL.gris }) : "") + pptRuns(t.val || "—", SZ.tuile * s, { b: true }) + (t.det ? pptRuns(t.det, 10 * s, { c: PPT_COUL.gris }) : "");
          xml += pptZone(ctx.id++, tx, ty, tw, th, corps, { forme: "roundRect", fond: PPT_COUL.tuile, ins: Math.round(90000 * s), ancre: "ctr", nom: "Tuile " + ctx.id }); });
      }
      else if (b.t === "img") { const w0 = l, h0 = h - 8 * s * PX_EMU; const w = Math.min(w0, h0 * b.W / b.H); const rid = ctx.image(b.data);
        xml += `<p:pic><p:nvPicPr><p:cNvPr id="${ctx.id++}" name="Graphique" descr="${xe(b.svg?.getAttribute("aria-label") || "Graphique")}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${pptXfrm(x, y, w, w * b.H / b.W)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`; }
      else if (b.t === "cols") { const n = b.cols.length, g = 300000, lc = (l - g * (n - 1)) / n; b.cols.forEach((c, i) => { xml += pptPlacer(c, x + i * (lc + g), y, lc, s, ctx); }); }
      y += h;
    });
    return xml;
  }
  async function pptImages(blocs) { for (const b of blocs) { if (b.t === "img") Object.assign(b, await pptSvgPng(b.svg)); if (b.t === "cols") for (const c of b.cols) await pptImages(c); } }

  // ─── 5. Une diapo
  const PPT_M = 457200; // marge 1,27 cm
  function pptDiapo(slideEl, info, ctx) {
    let xml = ""; const L = PPT_W - 2 * PPT_M;
    const cover = slideEl.querySelector(".slide-cover");
    if (cover) {
      const t = c => pptNet(pptTexte(cover.querySelector(c) || document.createElement("i")));
      const part = [...cover.querySelectorAll(".cover-part > span")].map(x => pptNet(pptTexte(x)));
      xml += pptZone(ctx.id++, PPT_M, 2000000, L, 900000, pptRuns(t(".cover-nom"), 40, { b: true, pPr: '<a:pPr algn="ctr"/>' }), { ancre: "b" });
      xml += pptZone(ctx.id++, PPT_M, 2950000, L, 500000, pptRuns(t(".cover-sous"), 20, { c: PPT_COUL.accent, pPr: '<a:pPr algn="ctr"/>' }));
      if (t(".code-pill")) xml += pptZone(ctx.id++, PPT_M, 3500000, L, 400000, pptRuns(t(".code-pill"), 14, { c: PPT_COUL.gris, pPr: '<a:pPr algn="ctr"/>' }));
      if (part.length) xml += pptZone(ctx.id++, PPT_M, 4300000, L, 1800000, pptRuns(part.join("\n"), 13, { c: PPT_COUL.gris, pPr: '<a:pPr algn="ctr"/>' }));
      return xml;
    }
    const titre = pptNet(pptTexte(slideEl.querySelector(".slide-titre h2") || document.createElement("i")));
    const sous = pptNet(pptTexte(slideEl.querySelector(".slide-titre .muted") || document.createElement("i")));
    xml += pptZone(ctx.id++, PPT_M, 300000, L, 620000, pptRuns(titre, 28, { b: true }), { ancre: "b", nom: "Titre" });
    let y = 980000;
    if (sous) { xml += pptZone(ctx.id++, PPT_M, y, L, 340000, pptRuns(sous, 14, { c: PPT_COUL.gris })); y += 380000; }
    xml += `<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="${ctx.id++}" name="Filet"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr>${pptXfrm(PPT_M, y + 40000, L, 0)}<a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:ln w="12700"><a:solidFill><a:srgbClr val="${PPT_COUL.trait}"/></a:solidFill></a:ln></p:spPr></p:cxnSp>`;
    y += 200000;
    const bas = PPT_H - 520000, dispo = bas - y; const blocs = info.blocs;
    let s = 1; while (s > 0.5 && blocs.reduce((h, b) => h + hauteurBloc(b, L, s), 0) > dispo) s -= 0.05;
    xml += pptPlacer(blocs, PPT_M, y, L, s, ctx);
    xml += pptZone(ctx.id++, PPT_M, PPT_H - 400000, L, 260000, pptRuns(info.pied, 10, { c: PPT_COUL.gris }));
    return xml;
  }

  // ─── 6. Le fichier : parties OOXML minimales (thème, masque, disposition vierge, diapos, images)
  const PPT_THEME = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Cockpit"><a:themeElements>
<a:clrScheme name="Cockpit"><a:dk1><a:srgbClr val="16283A"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="2F5D8A"/></a:dk2><a:lt2><a:srgbClr val="F3F6FA"/></a:lt2><a:accent1><a:srgbClr val="2F5D8A"/></a:accent1><a:accent2><a:srgbClr val="4FA89A"/></a:accent2><a:accent3><a:srgbClr val="CFB054"/></a:accent3><a:accent4><a:srgbClr val="D47FA6"/></a:accent4><a:accent5><a:srgbClr val="9A85D0"/></a:accent5><a:accent6><a:srgbClr val="E07B39"/></a:accent6><a:hlink><a:srgbClr val="2F5D8A"/></a:hlink><a:folHlink><a:srgbClr val="6B7280"/></a:folHlink></a:clrScheme>
<a:fontScheme name="Cockpit"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>
<a:fmtScheme name="Cockpit"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
<a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>`;
  const PPT_ARBRE = `<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>`;
  const PPT_DECL = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`;
  const pptRels = L => `${PPT_DECL}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${L.map(([id, type, cible]) => `<Relationship Id="${id}" Type="${type.startsWith("http") ? type : "http://schemas.openxmlformats.org/officeDocument/2006/relationships/" + type}" Target="${xe(cible)}"/>`).join("")}</Relationships>`;
  function pptFichier(diapos, titre) {
    const enc = new TextEncoder(); const F = []; const add = (nom, txt) => F.push({ nom, data: typeof txt === "string" ? enc.encode(txt) : txt });
    const n = diapos.length; const img = diapos.reduce((k, d) => k + d.images.length, 0);
    add("[Content_Types].xml", `${PPT_DECL}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${img ? '<Default Extension="png" ContentType="image/png"/>' : ""}`
      + `<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/><Override PartName="/ppt/viewProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml"/><Override PartName="/ppt/tableStyles.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>`
      + diapos.map((d, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join("") + `</Types>`);
    add("_rels/.rels", pptRels([["rId1", "officeDocument", "ppt/presentation.xml"], ["rId2", "http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties", "docProps/core.xml"], ["rId3", "extended-properties", "docProps/app.xml"]]));
    const maintenant = new Date().toISOString().replace(/\.\d+Z$/, "Z");
    add("docProps/core.xml", `${PPT_DECL}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xe(titre)}</dc:title><dc:creator>Cockpit Projet</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${maintenant}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${maintenant}</dcterms:modified></cp:coreProperties>`);
    add("docProps/app.xml", `${PPT_DECL}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Cockpit Projet</Application><Slides>${n}</Slides></Properties>`);
    add("ppt/presentation.xml", `${PPT_DECL}<p:presentation ${NS_PPT} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${diapos.map((d, i) => `<p:sldId id="${256 + i}" r:id="rId${10 + i}"/>`).join("")}</p:sldIdLst><p:sldSz cx="${PPT_W}" cy="${PPT_H}"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle><a:defPPr><a:defRPr lang="fr-FR"/></a:defPPr></p:defaultTextStyle></p:presentation>`);
    add("ppt/_rels/presentation.xml.rels", pptRels([["rId1", "slideMaster", "slideMasters/slideMaster1.xml"], ["rId2", "theme", "theme/theme1.xml"], ["rId3", "presProps", "presProps.xml"], ["rId4", "viewProps", "viewProps.xml"], ["rId5", "tableStyles", "tableStyles.xml"], ...diapos.map((d, i) => [`rId${10 + i}`, "slide", `slides/slide${i + 1}.xml`])]));
    add("ppt/presProps.xml", `${PPT_DECL}<p:presentationPr ${NS_PPT}/>`);
    add("ppt/viewProps.xml", `${PPT_DECL}<p:viewPr ${NS_PPT}><p:normalViewPr><p:restoredLeft sz="15620"/><p:restoredTop sz="94660"/></p:normalViewPr><p:gridSpacing cx="76200" cy="76200"/></p:viewPr>`);
    add("ppt/tableStyles.xml", `${PPT_DECL}<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>`);
    add("ppt/theme/theme1.xml", PPT_THEME);
    const niv = t => `<a:lvl1pPr><a:defRPr sz="${t}"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/></a:defRPr></a:lvl1pPr>`;
    add("ppt/slideMasters/slideMaster1.xml", `${PPT_DECL}<p:sldMaster ${NS_PPT}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${PPT_ARBRE}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle>${niv(2800)}</p:titleStyle><p:bodyStyle>${niv(1600)}</p:bodyStyle><p:otherStyle>${niv(1400)}</p:otherStyle></p:txStyles></p:sldMaster>`);
    add("ppt/slideMasters/_rels/slideMaster1.xml.rels", pptRels([["rId1", "slideLayout", "../slideLayouts/slideLayout1.xml"], ["rId2", "theme", "../theme/theme1.xml"]]));
    add("ppt/slideLayouts/slideLayout1.xml", `${PPT_DECL}<p:sldLayout ${NS_PPT} type="blank" preserve="1"><p:cSld name="Vierge"><p:spTree>${PPT_ARBRE}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`);
    add("ppt/slideLayouts/_rels/slideLayout1.xml.rels", pptRels([["rId1", "slideMaster", "../slideMasters/slideMaster1.xml"]]));
    let k = 0;
    diapos.forEach((d, i) => {
      add(`ppt/slides/slide${i + 1}.xml`, `${PPT_DECL}<p:sld ${NS_PPT}><p:cSld><p:spTree>${PPT_ARBRE}${d.xml}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`);
      add(`ppt/slides/_rels/slide${i + 1}.xml.rels`, pptRels([["rId1", "slideLayout", "../slideLayouts/slideLayout1.xml"], ...d.images.map((im, j) => [`rId${2 + j}`, "image", `../media/image${k + j + 1}.png`])]));
      d.images.forEach((im, j) => add(`ppt/media/image${k + j + 1}.png`, im)); k += d.images.length;
    });
    return ecrireZip(F);
  }

  // ─── 7. Export du copil choisi : les diapos cochées, dans l'ordre de présentation
  async function exporterPptx() {
    const p = proj(); const pl = p?.planning; if (!pl) return;
    const r = copilChoisi(pl); if (!r) { toast("Aucun copil à exporter"); return; }
    const nums = numerosCopil(pl); const d = prepCopil(r);
    const ids = DIAPOS.map(x => x.id).filter(id => d.diapos.includes(id) && (id !== "budget" || opt(p, "budget")));
    if (!ids.length) { toast("Aucune diapo cochée : coche-les dans la préparation du copil"); return; }
    toast("Préparation du PowerPoint…");
    const W = 1280; const boite = document.createElement("div");
    boite.style.cssText = `position:fixed;left:-20000px;top:0;width:${W}px;pointer-events:none`; boite.setAttribute("aria-hidden", "true"); document.body.appendChild(boite);
    try {
      const diapos = [];
      for (const [i, id] of ids.entries()) {
        boite.innerHTML = `<div class="deck"><section class="slide courante" style="max-width:${W}px">${diapo(id, p, pl, r, nums, W)}</section></div>`;
        const el = boite.querySelector(".slide");
        const blocs = pptBlocs(el); await pptImages(blocs);
        const images = []; const ctx = { id: 2, image: png => { images.push(png); return `rId${1 + images.length}`; } };
        const xml = pptDiapo(el, { blocs, pied: `${p.nom} · ${titreReu(r, nums)} · ${fmtDate(r.date)}        ${i + 1} / ${ids.length}` }, ctx);
        diapos.push({ xml, images });
      }
      const nom = `${titreReu(r, nums)} - ${p.code || p.nom} - ${r.date}`.replace(/[\\/:*?"<>|]+/g, "-");
      telecharger(`${nom}.pptx`, pptFichier(diapos, `${p.nom} · ${titreReu(r, nums)}`), "application/vnd.openxmlformats-officedocument.presentationml.presentation");
      toast(`PowerPoint téléchargé : ${ids.length} diapo${ids.length > 1 ? "s" : ""}, modifiable${ids.length > 1 ? "s" : ""}`);
    } catch (e) { console.error(e); toast("⚠️ Export PowerPoint impossible : " + e.message); }
    finally { boite.parentNode?.removeChild(boite); }
  }
  document.addEventListener("click", e => { if (e.target.closest?.("[data-act=cp-pptx]")) { e.preventDefault(); exporterPptx(); } });
