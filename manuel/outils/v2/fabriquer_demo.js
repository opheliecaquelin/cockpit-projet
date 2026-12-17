// Fabrique le dossier de données fictives du manuel : node fabriquer_demo.js <dossier>
const fs = require("fs"), path = require("path");
const APP = path.resolve(__dirname, "../../.."), D = process.argv[2];
fs.mkdirSync(D, { recursive: true });
global.window = global; let S; global.localStorage = { setItem: (k, v) => { S = JSON.parse(v); }, getItem: () => null };
eval(fs.readFileSync(path.join(APP, "data.js"), "utf8"));
eval(fs.readFileSync(path.join(__dirname, "../seed.js"), "utf8"));
const demo = JSON.parse(fs.readFileSync(path.join(APP, "DEMO - Portail RH en ligne.json"), "utf8"));
fs.writeFileSync(path.join(D, "DEMO - Portail RH en ligne.json"), JSON.stringify(demo, null, 1));
// les captures d'écran collées dans la démo (comptes rendus, décisions)
const CAP = path.join(APP, "documents", "captures");
if (fs.existsSync(CAP)) { fs.mkdirSync(path.join(D, "documents", "captures"), { recursive: true }); for (const f of fs.readdirSync(CAP)) fs.copyFileSync(path.join(CAP, f), path.join(D, "documents", "captures", f)); }
const annu = new Map(); (demo.personnes || []).forEach(x => annu.set(x.id, x));
for (const p of S.projets.filter(x => ["MSG", "RES"].includes(x.code))) {
  const ids = new Set(p.interlocuteurs.map(i => i.personneId)); const pers = S.annuaire.filter(x => ids.has(x.id)); pers.forEach(x => annu.set(x.id, x));
  fs.writeFileSync(path.join(D, `${p.code} - ${p.nom}.json`), JSON.stringify({ app: "cockpit-projet", type: "projet", version: 3, projet: p, personnes: pers }, null, 1));
}
S.annuaire.forEach(x => annu.has(x.id) || annu.set(x.id, x));
fs.writeFileSync(path.join(D, "_commun.json"), JSON.stringify({ app: "cockpit-projet", type: "commun", version: 3, actif: demo.projet.id, annuaire: [...annu.values()], calendrier: { alsace: false, pentecoteTravaillee: false, fermetures: [] }, theme: "essentiel", modeles: [], tplPerso: {} }, null, 1));
console.log(fs.readdirSync(D), annu.size);
