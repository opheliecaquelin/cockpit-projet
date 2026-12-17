# Complète le projet fictif « Portail RH » pour les captures du manuel : python3 seed_manuel.py <dossier>
import json, sys
F = sys.argv[1] + '/DEMO - Portail RH en ligne.json'
d = json.load(open(F, encoding='utf-8')); p = d['projet']
n = [0]
def uid(): n[0] += 1; return f"man{n[0]:04d}"
Q = p.setdefault('qualite', {"tests": {"mode": "ici", "outil": "", "lien": "", "resume": {}}, "anomalies": {"mode": "ici", "outil": "", "lien": ""}})
c1, c2 = uid(), uid()
Q['campagnes'] = [{"id": c1, "nom": "Recette fonctionnelle", "debut": "2026-11-30", "fin": "2026-12-18"}, {"id": c2, "nom": "Recette utilisateurs", "debut": "2027-02-01", "fin": "2027-02-19"}]
cas = [("RF-01", "Poser une demande de congé", "Congés", "ok"), ("RF-02", "Valider une demande (manager)", "Congés", "ok"), ("RF-03", "Refuser une demande avec motif", "Congés", "ko"),
       ("RF-04", "Consulter son solde de congés", "Congés", "ok"), ("RF-05", "Télécharger son bulletin de paie", "Paie", "bloque"), ("RF-06", "Modifier son adresse postale", "Dossier salarié", "ok"),
       ("RF-07", "Déclarer un arrêt maladie", "Absences", ""), ("RF-08", "Exporter les absences vers la paie", "Paie", ""), ("RF-09", "Recevoir la notification de validation", "Congés", "ok"), ("RF-10", "Se connecter avec son compte Windows", "Socle", "ok")]
Q['cas'] = [{"id": uid(), "ref": r, "titre": t, "fonction": f, "campagneId": c1, "testeur": "Nadia Roux", "etapes": "", "attendu": "", "statut": s, "joueLe": "2026-12-09" if s else "", "commentaire": ""} for r, t, f, s in cas]
anos = [("Le motif de refus n'est pas envoyé au salarié", "majeure", "encours"), ("Bulletin de paie : erreur 500 au téléchargement", "bloquante", "nouvelle"),
        ("Libellé tronqué sur l'écran du solde", "mineure", "corrigee"), ("Couleur du bouton Valider peu lisible", "mineure", "fermee")]
Q['anos'] = [{"id": uid(), "num": i, "titre": t, "description": "", "gravite": g, "statut": s, "env": "Recette", "detecteeLe": f"2026-12-0{i + 4}", "par": "Nadia Roux", "assigne": "Élise Dubois", "casId": "", "lien": "", "corrigeeLe": "", "captures": [], "ext": ""} for i, (t, g, s) in enumerate(anos, 1)]
for ci, ai in ((2, 0), (4, 1)): Q['cas'][ci]['anoId'] = Q['anos'][ai]['id']; Q['anos'][ai]['casId'] = Q['cas'][ci]['id']
pops = [("Salariés", "fort", "Plus de formulaire papier : tout passe par le portail.", "1 200", "Sophie Laurent", [("2026-10-12", 2), ("2026-11-23", 3)]),
        ("Managers", "fort", "Valident les congés en ligne, sous 48 h.", "140", "Claire Martin", [("2026-10-12", 1), ("2026-11-23", 2)]),
        ("Gestionnaires RH", "moyen", "Ne ressaisissent plus les demandes.", "12", "Hélène Garnier", [("2026-10-12", 3), ("2026-11-23", 4)]),
        ("Direction", "faible", "Tableaux de bord d'absentéisme.", "8", "Claire Martin", [("2026-11-23", 4)])]
p['conduite'] = {"populations": []}
for nom, imp, ch, eff, rel, adh in pops:
    pid = uid(); p['conduite']['populations'].append({"id": pid, "nom": nom, "impact": imp, "change": ch, "effectif": eff, "relais": rel, "adhesion": [{"d": a, "n": b} for a, b in adh]})
    if nom in ("Salariés", "Managers"):
        p['actions'].append({"id": uid(), "texte": f"Présenter le portail aux {nom.lower()} en réunion d'équipe", "responsable": rel, "echeance": "2027-01-15", "fait": False, "creeLe": "2026-12-01", "typeCdc": "com", "source": {"type": "conduite", "id": pid}, "notes": ""})
mgr = p['conduite']['populations'][1]['id']
p['formation'] = {"sessions": [
  {"id": uid(), "titre": "Prise en main pour les managers", "date": "2026-12-03", "heure": "10:00", "duree": "90", "lieu": "Salle Garonne", "formateur": "Sophie Laurent", "capacite": "12", "populationId": mgr, "notes": "",
   "inscrits": [{"id": uid(), "nom": x, "email": "", "present": pr, "note": no, "com": ""} for x, pr, no in [("Antoine Mercier", True, "5"), ("Laura Fontaine", True, "4"), ("Mathieu Blanc", False, ""), ("Inès Morel", True, "4")]]},
  {"id": uid(), "titre": "Le portail pour les salariés (visio)", "date": "2027-01-12", "heure": "14:00", "duree": "45", "lieu": "Teams", "formateur": "Élise Dubois", "capacite": "80", "populationId": "", "notes": "", "inscrits": []}],
  "ressources": [{"id": uid(), "type": "faq", "titre": "FAQ du portail RH", "lien": "https://intranet.exemple.fr/portail-rh/faq"}]}
p['benefices'] = {"dates": {}, "lignes": [
  {"id": uid(), "lib": "Demandes de congé faites en ligne", "objectif": "", "indicateur": "Part des demandes faites sur le portail", "unite": "%", "depart": "0", "cible": "90", "sens": "hausse", "responsable": "Claire Martin", "mesures": {}},
  {"id": uid(), "lib": "Temps de ressaisie RH par semaine", "objectif": "", "indicateur": "Jours passés à ressaisir", "unite": "j", "depart": "3", "cible": "1", "sens": "baisse", "responsable": "Hélène Garnier", "mesures": {}}]}
M = p.setdefault('mco', {})
M['liens'] = {"ticketing": "https://support.exemple.fr", "stats": "https://stats.exemple.fr/portail-rh", "supervision": "", "doc": "", "backlog": ""}
M['support'] = {"n1": "Centre de services interne", "n2": "Éditeur (TMA)", "editeur": "", "horaires": "8h-18h, jours ouvrés", "escalade": "N1 vers N2 sous 4 h ouvrées"}
M['lot'] = {"nom": "Version 1.1", "date": "2027-06-15"}
M['backlog'] = [{"id": uid(), "titre": t, "type": ty, "source": so, "sourceId": "", "priorite": pr, "estimation": es, "statut": st, "demandeur": "", "notes": "", "creeLe": "2026-12-01", "ext": ""}
  for t, ty, so, pr, es, st in [("Notes de frais dans le portail", "evolution", "metier", "haute", "15", "retenu"), ("Rappel automatique aux managers après 48 h", "amelioration", "utilisateur", "moyenne", "3", "idee"), ("Couleur du bouton Valider", "correctif", "anomalie", "basse", "0.5", "planifie")]]
p['renouvellements'] = [{"id": uid(), "libelle": "Licences de l'éditeur de paie", "type": "licence", "fournisseur": "PaieSoft", "montant": "18000", "echeance": "2027-01-05", "preavis": 30, "notes": "", "arrete": False, "historique": []},
  {"id": uid(), "libelle": "Hébergement du portail", "type": "contrat", "fournisseur": "Hébergeur cloud", "montant": "6000", "echeance": "2027-09-30", "preavis": 90, "notes": "", "arrete": False, "historique": []}]
json.dump(d, open(F, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print("ok", n[0])
# « Réservation de salles » (projet clos) : planning, RACI et support, pour que ses étapes passées soient complètes
import glob, os
R = glob.glob(sys.argv[1] + '/RES - *.json')
if R:
  r = json.load(open(R[0], encoding='utf-8'))
  r['projet'].update(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'res_complements.json'), encoding='utf-8')))
  json.dump(r, open(R[0], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
