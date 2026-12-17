(() => {
  "use strict";

  const STORAGE_KEY = "cockpit-language";
  let language = "fr";
  let catalogues = { fr: {}, en: {} };
  let englishDefaults = {};
  let englishOverrides = {};
  let reverseText = {};
  let reversePatterns = [];
  let partialTranslations = [];
  let retourFr = false;
  // nombre, date (« 05 Oct 2026 », « 28 déc. »), heure, durée : ce qui peut varier dans un libellé généré par l'appli
  const VALEUR_NEUTRE = /^$|^[\d\s.,:/%+\-–h€k#n°()]*$|^(\p{L}{2,4}\.? )?\d{1,2} \p{L}{3,5}\.?( \d{4})?$/u;
  let paused = false; // contrôle de traduction : affiche les textes source
  // textes saisis par l'utilisateur (projets, annuaire…) : l'appli les communique à chaque affichage
  let userTexts = new Set(); let userSource = null, userEtat = "";
  function setUserData(data, force) {
    if ((language !== "en" && !force) || !data) return;
    const etat = JSON.stringify(data);
    if (data === userSource && etat === userEtat) return;
    userSource = data; userEtat = etat; const set = new Set();
    const walk = v => {
      if (typeof v === "string") { const t = normalizeText(v).trim(); if (t.length > 1 && t.length < 2000) { set.add(t); if (/\n/.test(v)) v.split("\n").forEach(l => { const x = normalizeText(l).trim(); if (x.length > 1) set.add(x); }); } }
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") for (const k in v) walk(v[k]);
    };
    walk(data); userTexts = set;
  }
  const acceptedSameInEnglish = new Set([
    "language.english", "module.budget", "planning.sprints", "planning.method.agile",
    "deliverables.templates", "common.contact", "category.adoptionShort", "settings.data.summary", "auto.1430a8ffd6a5",
    "auto.9a85590b2982"
  ]);

  const current = () => catalogues[language] || catalogues.fr;
  const RE_EMOJI = /\p{Extended_Pictographic}/u;
  const sansEmoji = v => v.replace(/\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier})*\uFE0F?/gu, "").replace(/\s+/g, " ").trim();
  let reverseSansEmoji = {};
  const normalizeText = value => value.normalize("NFC").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ");
  const translate = (key, params) => {
    let value = current()[key] ?? catalogues.fr[key] ?? key;
    if (language === "en" && typeof value === "string" && value.includes("«")) value = value.replace(/«\s?/g, "“").replace(/\s?»/g, "”");
    if (typeof value !== "string" || params == null) return value;
    return value.replace(/\{\{(\w+)\}\}/g, (_, name) => String(params[name] ?? ""));
  };

  // texte déjà traduit par nous : on ne le retraduit pas (sinon une traduction qui contient sa source boucle à l'infini)
  const dejaTraduits = new WeakMap();
  function translateNode(node, depuisMutation = false) {
    if (paused) return;
    if (node.parentElement?.closest("[data-keep-source], textarea, [contenteditable=''], [contenteditable=true], pre")) return; // jamais le contenu d'un champ : ce serait modifier tes données
    const original = node.nodeValue;
    if (depuisMutation && dejaTraduits.get(node) === original) return;
    const trimmed = original.trim();
    const value = translateValue(trimmed);
    if (value == null) return;
    if (value !== trimmed) { node.nodeValue = original.replace(trimmed, value); dejaTraduits.set(node, node.nodeValue); }
  }

  // une valeur capturée garde ses espaces autour ; seul son contenu est traduit
  const traduireValeur = v => { const t = v.trim(); if (!t) return v; const r = translateValue(t); return r == null ? v : v.replace(t, r); };
  function translateValue(value) {
    const r = translateValueBrut(value);
    return r != null && language === "en" && r.includes("«") && r !== normalizeText(value) ? r.replace(/«\s*/g, "“").replace(/\s*»/g, "”").replace(/“\s+/g, "“").replace(/\s+”/g, "”") : r;
  }
  function translateValueBrut(value) {
    const normalized = normalizeText(value);
    // un seul caractère (lettres du RACI « R A C I », initiales…) ne se traduit jamais : « A » n'est pas « Une »
    if (/^[A-Za-z0-9]$/.test(normalized) || !normalized.trim()) return null;
    const key = reverseText[normalized];
    if (key) return translate(key);
    // le thème « À l'essentiel » retire les emojis des libellés : « 🗓️ Date et heure » s'affiche « Date et heure »
    const cleSansEmoji = reverseSansEmoji[normalized];
    if (cleSansEmoji) return sansEmoji(translate(cleSansEmoji));
    // un texte saisi par l'utilisateur ne se traduit pas, sauf s'il reprend un libellé de l'appli :
    // mot pour mot (ci-dessus) ou avec seulement des nombres et des dates qui changent (« après le sprint 2 »)
    const saisi = userTexts.has(normalized);
    // en français, l'appli s'affiche déjà dans sa langue source : seuls les textes exacts servent (retour depuis l'anglais)
    if (language === "fr" && !retourFr) return null;
    // libellé assemblé dont chaque morceau est un libellé connu (« Changement de priorités stratégiques — Identifié ») :
    // on traduit morceau par morceau, avant qu'un modèle trop large (« Changement {{v}} ») ne l'attrape
    if (language === "en" && !saisi) for (const sep of [" — ", " · "]) {
      if (!normalized.includes(sep)) continue;
      const parts = normalized.split(sep).map(x => x.trim());
      const connu = x => VALEUR_NEUTRE.test(x) || reverseText[x] || reverseSansEmoji[x] || userTexts.has(x);
      if (parts.length > 1 && parts.every(connu) && parts.some(x => reverseText[x] || reverseSansEmoji[x])) return parts.map(x => translateValue(x) ?? x).join(sep);
    }
    for (const pattern of reversePatterns) {
      if (pattern.anchor && !normalized.includes(pattern.anchor)) continue;
      const match = pattern.regex.exec(normalized);
      if (!match) continue;
      if (saisi && match.slice(1).some(v => !VALEUR_NEUTRE.test(v.trim()))) continue;
      let result = translate(pattern.key); if (pattern.sansEmoji) result = sansEmoji(result);
      if (pattern.names.every(name => name === "v" || name === "n")) {
        // textes de l'appli : {{v}} dans l'ordre ; {{x}} = valeur sans équivalent en anglais (accord « s » d'un adjectif)
        let i = 0;
        return result.replace(/\{\{[vnx]\}\}/g, tok => { const captured = match[++i] ?? ""; return tok === "{{x}}" ? "" : traduireValeur(captured); });
      }
      pattern.names.forEach((name, index) => {
        const captured = match[index + 1];
        result = result.replace(`{{${name}}}`, translateValue(captured) ?? captured);
      });
      return result;
    }
    // libellés assemblés (« Réunions · 1 », « Aide : … ») : chaque morceau est traduit séparément
    if (language === "en" && !saisi) {
      // « · », « ＋ », « ◆ » en début de libellé, « · » en fin
      const bord = /^([·＋◆•] )([\s\S]+)$|^([\s\S]+?)( ·|…)$/.exec(normalized);
      if (bord) { const coeur = bord[2] ?? bord[3]; const r = translateValue(coeur); if (r != null && r !== coeur) return (bord[1] || "") + r + (bord[4] || ""); }
      for (const sep of [" · ", " : ", " — ", " → ", " | ", ", "]) {
        if (!normalized.includes(sep)) continue;
        const parts = normalized.split(sep);
        const tr = parts.map(p => (p.trim() ? (translateValue(p.trim()) ?? p) : p));
        if (tr.some((t, i) => t !== parts[i])) return tr.join(sep === " : " ? ": " : sep);
      }
    }
    return translateFragments(normalized);
  }

  // traduction mot à mot désactivée : elle produisait des phrases mi-françaises mi-anglaises
  // et touchait les textes saisis par l'utilisateur. Chaque texte de l'appli a sa traduction complète.
  function translateFragments(value) {
    if (true || language !== "en" || !value) return null;
    let result = value;
    for (const { source, key, regex } of partialTranslations) {
      regex.lastIndex = 0;
      const found = regex.test(result);
      regex.lastIndex = 0;
      const target = translate(key);
      if (!target || target === source || !found) continue;
      result = result.replace(regex, (...args) => (typeof args[1] === "string" ? args[1] : "") + target);
      regex.lastIndex = 0;
    }
    return result === value ? null : result;
  }

  function patternFor(source, key, cible) {
    const names = [];
    const morceaux = normalizeText(source).split(/(\{\{\w+\}\})/g);
    // positions que la traduction efface ({{x}}) : ce ne sont que des marques d'accord
    const muets = []; let rang = 0;
    if (typeof cible === "string") for (const m of cible.matchAll(/\{\{(\w+)\}\}/g)) { if (m[1] === "x") muets.push(rang); rang++; }
    let idx = -1;
    const parts = morceaux.map((part, i) => {
      const placeholder = /^\{\{(\w+)\}\}$/.exec(part);
      // collé à la fin d'un mot et effacé en anglais (« critique{{v}} » → « critical{{x}} ») : une marque d'accord (s, e, es), jamais une phrase entière
      if (placeholder) idx++;
      if (placeholder && muets.includes(idx) && i > 0 && /\p{L}$/u.test(morceaux[i - 1])) { names.push(placeholder[1]); return "(\\p{L}{0,2})"; }
      if (placeholder) { names.push(placeholder[1]); return placeholder[1] === "n" ? "(\\d+)" : "((?:(?! · )[\\s\\S])*?)"; } // {{n}} : un nombre seul ; une valeur ne déborde jamais sur un « · » (libellés assemblés, traduits morceau par morceau)
      return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    });
    const anchor = normalizeText(source).split(/\{\{\w+\}\}/).sort((a, b) => b.length - a.length)[0] || "";
    const fixe = normalizeText(source).replace(/\{\{\w+\}\}/g, "").length;
    return { regex: new RegExp(`^${parts.join("")}$`, "u"), key, names, anchor, fixe };
  }

  function apply(root) {
    if (!root || paused) return;
    if (root.nodeType === Node.TEXT_NODE) { translateNode(root); return; }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) translateNode(node);

    const elements = root.nodeType === Node.ELEMENT_NODE ? [root, ...root.querySelectorAll("*")] : [...root.querySelectorAll("*")];
    for (const el of elements) {
      if (el.closest?.("[data-keep-source]")) continue;
      for (const attr of ["title", "aria-label", "placeholder"]) {
        const original = el.getAttribute(attr);
        const localized = original == null ? null : translateValue(original.trim());
        if (localized != null && localized !== original.trim()) el.setAttribute(attr, localized);
      }
    }
  }

  async function loadCatalogues() {
    const [fr, en] = await Promise.all([
      fetch("locales/fr.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error("fr.json indisponible"); return r.json(); }),
      fetch("locales/en.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error("en.json indisponible"); return r.json(); })
    ]);
    englishDefaults = { ...en };
    try {
      const stored = JSON.parse(localStorage.getItem("cockpit-label-overrides-en") || "{}");
      englishOverrides = stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
    } catch (_) { englishOverrides = {}; }
    catalogues = { fr, en: { ...en } };
    for (const [key, value] of Object.entries(englishOverrides)) {
      if (key in en && typeof value === "string") catalogues.en[key] = value;
    }
    rebuildIndexes();
    try { language = localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "fr"; } catch (_) {}
    document.documentElement.lang = language;
    const select = document.getElementById("languageSelect");
    if (select) select.value = language;
  }

  function rebuildIndexes() {
    reverseText = {};
    for (const [key, value] of Object.entries(catalogues.fr)) reverseText[normalizeText(value)] = key;
    for (const [key, value] of Object.entries(catalogues.en)) reverseText[normalizeText(value)] = key;
    reverseSansEmoji = {};
    for (const locale of [catalogues.fr, catalogues.en]) for (const [key, value] of Object.entries(locale)) {
      if (typeof value !== "string" || !RE_EMOJI.test(value)) continue;
      const nu = sansEmoji(normalizeText(value)); if (nu.length > 1 && !reverseText[nu] && !reverseSansEmoji[nu]) reverseSansEmoji[nu] = key;
    }
    reversePatterns = [];
    for (const locale of [catalogues.fr, catalogues.en]) {
      for (const [key, value] of Object.entries(locale)) {
        // un modèle presque sans texte fixe (« {{a}} {{b}} ») reconnaîtrait n'importe quelle phrase : on l'écarte
        if (typeof value === "string" && value.includes("{{") && value.replace(/\{\{\w+\}\}/g, "").replace(/[\s\p{P}\p{S}]/gu, "").length >= 1) reversePatterns.push(patternFor(value, key, catalogues.en[key]));
      }
    }
    // les mêmes modèles sans leurs emojis (le thème « À l'essentiel » les retire de l'écran)
    for (const locale of [catalogues.fr, catalogues.en]) for (const [key, value] of Object.entries(locale)) {
      if (typeof value !== "string" || !value.includes("{{") || !RE_EMOJI.test(value)) continue;
      const nu = sansEmoji(value); if (nu.replace(/\{\{\w+\}\}/g, "").replace(/[\s\p{P}\p{S}]/gu, "").length < 1) continue;
      const m = patternFor(nu, key, catalogues.en[key]); m.sansEmoji = true; reversePatterns.push(m);
    }
    // le modèle le plus précis d'abord : celui qui a le plus de texte fixe
    reversePatterns.sort((a, b) => b.fixe - a.fixe);
    const partialPrefixes = ["common.", "module.", "dashboard.", "planning.", "settings.", "stage.", "status.", "theme."];
    partialTranslations = [];
    for (const [source, key] of Object.entries(reverseText)) {
      if (catalogues.en[key] === undefined || !partialPrefixes.some(prefix => key.startsWith(prefix))) continue;
      if (typeof catalogues.fr[key] !== "string" || catalogues.fr[key].includes("{{")) continue;
      const escaped = source.replace(/[.*+?^$|(){}[\]\\]/g, "\\$&");
      const startsWithWord = /^[\p{L}\p{N}]/u.test(source);
      const endsWithWord = /[\p{L}\p{N}]$/u.test(source);
      const left = startsWithWord ? "(^|[^\\p{L}\\p{N}])" : "";
      const right = endsWithWord ? "(?=$|[^\\p{L}\\p{N}])" : "";
      partialTranslations.push({ source, key, regex: new RegExp(left + escaped + right, "gu") });
    }
    partialTranslations.sort((a, b) => b.source.length - a.source.length);
  }

  function entries() {
    return Object.keys(catalogues.fr).map(key => {
      const fr = catalogues.fr[key];
      const en = catalogues.en[key] ?? englishDefaults[key] ?? "";
      const untranslated = !String(en).trim() || (normalizeText(String(en).trim()) === normalizeText(String(fr).trim()) && !acceptedSameInEnglish.has(key));
      return { key, fr, en, overridden: key in englishOverrides, untranslated };
    });
  }

  function setEnglishOverride(key, value) {
    if (!(key in englishDefaults) || typeof value !== "string") return { ok: false, reason: "unknown-key" };
    const expected = (englishDefaults[key].match(/\{\{\w+\}\}/g) || []).sort().join("|");
    const actual = (value.match(/\{\{\w+\}\}/g) || []).sort().join("|");
    if (expected !== actual) return { ok: false, reason: "placeholders" };
    const previous = catalogues.en[key];
    if (value === englishDefaults[key]) delete englishOverrides[key];
    else englishOverrides[key] = value;
    catalogues.en[key] = value;
    try { localStorage.setItem("cockpit-label-overrides-en", JSON.stringify(englishOverrides)); } catch (_) {}
    rebuildIndexes();
    reverseText[normalizeText(previous)] = key;
    apply(document.body);
    return { ok: true };
  }

  function resetEnglishOverrides() {
    const previous = { ...catalogues.en };
    englishOverrides = {};
    catalogues.en = { ...englishDefaults };
    try { localStorage.removeItem("cockpit-label-overrides-en"); } catch (_) {}
    rebuildIndexes();
    for (const [key, value] of Object.entries(previous)) reverseText[normalizeText(value)] = key;
    apply(document.body);
  }

  function setLanguage(next) {
    if (next !== "fr" && next !== "en") return;
    language = next;
    document.documentElement.lang = language;
    try { localStorage.setItem(STORAGE_KEY, language); } catch (_) {}
    retourFr = true; try { apply(document.body); } finally { retourFr = false; }
    document.dispatchEvent(new CustomEvent("cockpit-language-change", { detail: { language } }));
  }

  const ready = loadCatalogues().catch(error => {
    console.error("Impossible de charger les langues de Cockpit Projet", error);
    document.documentElement.lang = "fr";
    const select = document.getElementById("languageSelect");
    if (select) select.value = "fr";
  });
  // fenêtres du navigateur (confirmer, alerter, demander) : leur message est traduit aussi
  const traduireMessage = msg => {
    if (language !== "en" || typeof msg !== "string") return msg;
    const tout = translateValue(msg.trim());
    if (tout != null && tout !== normalizeText(msg.trim())) return tout;
    return msg.split("\n").map(l => (l.trim() ? (translateValue(l.trim()) ?? l) : l)).join("\n");
  };
  for (const nom of ["alert", "confirm", "prompt"]) {
    const natif = window[nom].bind(window);
    window[nom] = (msg, ...reste) => natif(traduireMessage(msg), ...reste);
  }
  window.I18N = { ready, get language() { return language; }, t: translate, setUserData,
    // contrôle : ce que deviendrait ce texte en anglais (null = pas de traduction)
    setPaused: b => { paused = !!b; },
    probe: v => { const l = language; language = "en"; try { return translateValue(String(v ?? "")); } finally { language = l; } }, translateText: value => translateValue(String(value ?? "")) ?? String(value ?? ""), apply, setLanguage, entries, setEnglishOverride, resetEnglishOverrides };
  ready.then(() => {
    apply(document.documentElement);
    new MutationObserver(records => {
      for (const record of records) {
        if (record.type === "characterData") translateNode(record.target, true);
        else for (const added of record.addedNodes) if (added.nodeType === Node.ELEMENT_NODE || added.nodeType === Node.TEXT_NODE) apply(added);
      }
    }).observe(document.body, { childList: true, characterData: true, subtree: true });
  });
})();
