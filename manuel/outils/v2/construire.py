#!/usr/bin/env python3
# Construit manuel/index.html à partir de manuel.txt (format source simple, voir l'en-tête du fichier)
import re, os, html
H = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.normpath(os.path.join(H, "..", ".."))
src = open(os.path.join(H, "manuel.txt"), encoding="utf-8").read().splitlines()
modele = open(os.path.join(H, "manuel-v3.6-sauvegarde.html"), encoding="utf-8").read()
tete = modele[:modele.index("<body>")]
script = modele[modele.index('<div class="lb"'):]

def inl(t):
    t = re.sub(r"\[\[(.+?)\]\]", r'<span class="bouton">\1</span>', t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
    return t

chaps, out, i = [], [], 0
mode = None  # liste en cours : ul, ol, table, leg
def fermer():
    global mode
    if mode == "ul": out.append("</ul>")
    elif mode == "ol": out.append("</ol>")
    elif mode == "table": out.append("</table>")
    elif mode == "leg": out.append("</ul></figcaption></figure>")
    elif mode == "fig": out.append("</figure>")
    mode = None
for ligne in src + ["= FIN | x"]:
    l = ligne.rstrip()
    if not l.strip():
        if mode in ("ul", "ol", "table", "leg", "fig"): fermer()
        continue
    if l.startswith("= "):
        fermer()
        if chaps: out.append("  </section>")
        ident, titre = [x.strip() for x in l[2:].split("|", 1)]
        if ident == "FIN": break
        chaps.append((ident, titre)); n = len(chaps)
        out.append(f'  <section class="chap" id="{ident}">\n    <header><span class="num">{n}</span><h2>{html.escape(titre, quote=False)}</h2></header>')
        continue
    if l.startswith("> "): fermer(); out.append(f'    <p class="enbref">{inl(l[2:])}</p>'); continue
    if l.startswith("@"): fermer(); out.append(f'    <span id="{l[1:].strip()}"></span>'); continue
    m = re.match(r"## (.+?)(?:\s*\{#([\w-]+)\})?$", l)
    if m:
        fermer(); ida = ' id="%s"' % m.group(2) if m.group(2) else ""
        out.append(f'    <h3{ida}>{inl(m.group(1))}</h3>'); continue
    m = re.match(r'\[fig (\S+) "(.+?)"( etroit)?\]$', l)
    if m:
        fermer(); nom, alt, et = m.groups()
        assert os.path.exists(os.path.join(RACINE, "captures", nom + ".png")), nom
        out.append(f'    <figure class="ecran{" etroit" if et else ""}">\n      <img src="captures/{nom}.png" alt="{html.escape(alt)}" loading="lazy">')
        mode = "fig"; continue
    m = re.match(r"(\d+)\. (.+)$", l)
    if m and mode in ("fig", "leg"):
        if mode == "fig": out.append('      <figcaption><ul class="legende">'); mode = "leg"
        out.append(f'        <li><span class="pastille">{m.group(1)}</span><span>{inl(m.group(2))}</span></li>'); continue
    if mode in ("fig", "leg"): fermer()
    m = re.match(r"!(astuce|attention|retenir) (.+)$", l)
    if m: fermer(); out.append(f'    <div class="{m.group(1)}">{inl(m.group(2))}</div>'); continue
    if l.startswith("- ") or l.startswith("+ "):
        voulu = "ul" if l[0] == "-" else "ol"
        if mode != voulu: fermer(); out.append("    <ul>" if voulu == "ul" else '    <ol class="etapes">'); mode = voulu
        out.append(f"      <li>{inl(l[2:])}</li>"); continue
    if l.startswith("|"):
        cells = [c.strip() for c in l.strip("|").split("|")]
        if mode != "table": fermer(); out.append('    <table class="simple">'); mode = "table"; out.append("      <tr>" + "".join(f"<th>{inl(c)}</th>" for c in cells) + "</tr>"); continue
        if cells[0] == "" and len(cells) > 1: out.append("      <tr>" + "".join(f"<th>{inl(c)}</th>" for c in cells) + "</tr>"); continue
        out.append("      <tr>" + "".join(f"<td>{inl(c)}</td>" for c in cells) + "</tr>"); continue
    fermer(); out.append(f"    <p>{inl(l)}</p>")
out.append("  </section>")

som = "\n".join(f'    <li><a href="#{i}"><b>{n}</b> {html.escape(t, quote=False)}</a></li>' for n, (i, t) in enumerate(chaps, 1))
page = f"""{tete}<body>
<div class="page">
<nav class="sommaire" aria-label="Sommaire">
  <div class="marque"><img src="../icon.svg" alt="" width="30" height="30"> Cockpit Projet</div>
  <div class="sous">Manuel utilisateur</div>
  <ol>
{som}
  </ol>
</nav>

<main>
  <div class="couverture">
    <h1>Cockpit Projet<br>le manuel pas à pas</h1>
    <p>Piloter un projet de A à Z au même endroit : planning, risques, copils, comptes rendus, décisions, actions, livrables, budget et retex.</p>
    <div class="trois">
      <div><b>1</b>Tes données restent <strong>sur ton poste</strong>, dans le dossier de ton choix : un fichier par projet.</div>
      <div><b>2</b><strong>Tout s'enregistre tout seul</strong>, à chaque modification. Pas de bouton « Enregistrer » à chercher.</div>
      <div><b>3</b>L'appli <strong>propose</strong> (planning, réunions, ordres du jour…), <strong>tu gardes la main</strong> : tout est modifiable.</div>
    </div>
  </div>

  <div class="astuce">Les <span class="pastille" style="display:inline-grid;width:24px;height:24px;font-size:.8rem;vertical-align:middle">1</span> pastilles orange sur les captures renvoient aux explications numérotées juste en dessous. Clique sur une capture pour l'agrandir. Les projets montrés sont fictifs. Les noms de boutons sont écrits <span class="bouton">comme ceci</span>, les entrées du menu et les pages <b>en gras</b>.</div>

{chr(10).join(out)}
</main>
</div>

{script}"""
open(os.path.join(RACINE, "index.html"), "w", encoding="utf-8").write(page)
print(len(chaps), "chapitres,", page.count("<figure"), "captures")
