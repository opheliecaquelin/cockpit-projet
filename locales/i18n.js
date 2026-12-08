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
  const acceptedSameInEnglish = new Set([
    "language.english", "module.budget", "planning.sprints", "planning.method.agile",
    "deliverables.templates", "common.contact", "category.adoptionShort", "settings.data.summary", "auto.1430a8ffd6a5",
    "auto.9a85590b2982"
  ]);

  const current = () => catalogues[language] || catalogues.fr;
  const normalizeText = value => value.normalize("NFC").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\u00a0/g, " ");
  const translate = (key, params) => {
    const value = current()[key] ?? catalogues.fr[key] ?? key;
    if (typeof value !== "string" || params == null) return value;
    return value.replace(/\{\{(\w+)\}\}/g, (_, name) => String(params[name] ?? ""));
  };

  function translateNode(node) {
    if (node.parentElement?.closest("[data-keep-source]")) return;
    const original = node.nodeValue;
    const trimmed = original.trim();
    const value = translateValue(trimmed);
    if (value == null) return;
    if (value !== trimmed) node.nodeValue = original.replace(trimmed, value);
  }

  function translateValue(value) {
    const normalized = normalizeText(value);
    const key = reverseText[normalized];
    if (key) return translate(key);
    for (const pattern of reversePatterns) {
      const match = pattern.regex.exec(normalized);
      if (!match) continue;
      let result = translate(pattern.key);
      pattern.names.forEach((name, index) => {
        const captured = match[index + 1];
        result = result.replace(`{{${name}}}`, translateValue(captured) ?? captured);
      });
      return result;
    }
    return translateFragments(normalized);
  }

  function translateFragments(value) {
    if (language !== "en" || !value) return null;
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

  function patternFor(source, key) {
    const names = [];
    const parts = normalizeText(source).split(/(\{\{\w+\}\})/g).map(part => {
      const placeholder = /^\{\{(\w+)\}\}$/.exec(part);
      if (placeholder) { names.push(placeholder[1]); return "([\\s\\S]*?)"; }
      return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    });
    return { regex: new RegExp(`^${parts.join("")}$`), key, names };
  }

  function apply(root) {
    if (!root) return;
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
    reversePatterns = [];
    for (const locale of [catalogues.fr, catalogues.en]) {
      for (const [key, value] of Object.entries(locale)) {
        if (typeof value === "string" && value.includes("{{")) reversePatterns.push(patternFor(value, key));
      }
    }
    reversePatterns.sort((a, b) => b.regex.source.length - a.regex.source.length);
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
    apply(document.body);
    document.dispatchEvent(new CustomEvent("cockpit-language-change", { detail: { language } }));
  }

  const ready = loadCatalogues().catch(error => {
    console.error("Impossible de charger les langues de Cockpit Projet", error);
    document.documentElement.lang = "fr";
    const select = document.getElementById("languageSelect");
    if (select) select.value = "fr";
  });
  window.I18N = { ready, get language() { return language; }, t: translate, translateText: value => translateValue(String(value ?? "")) ?? String(value ?? ""), apply, setLanguage, entries, setEnglishOverride, resetEnglishOverrides };
  ready.then(() => {
    apply(document.documentElement);
    new MutationObserver(records => {
      for (const record of records) {
        if (record.type === "characterData") translateNode(record.target);
        else for (const added of record.addedNodes) if (added.nodeType === Node.ELEMENT_NODE || added.nodeType === Node.TEXT_NODE) apply(added);
      }
    }).observe(document.body, { childList: true, characterData: true, subtree: true });
  });
})();
