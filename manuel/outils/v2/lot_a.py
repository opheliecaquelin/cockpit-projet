import json, os
H = os.path.dirname(os.path.abspath(__file__))
L = [
 {"nom": "c01-menu", "vp": [1280, 960], "js": """await fermer(); await nav('sante'); await pill('Synthèse'); await haut();
const R = marquer([['.es-marque', 1, 'r'], ['.es-chercher', 2, 'r'], ['#esNav [data-id=aujourdhui]', 3, 'r'], ['#esNav [data-id=biblio]', 4, 'r'], ['.es-projet', 5, 'r'], ['#esNav .es-lien[data-id=sante]', 6, 'r'], ['.es-parcours', 7, 'r'], ['[data-act=es-plus]', 8, 'r'], ['#esNav [data-id=parametres]', 9, 'r'], ['.es-aide summary', 10, 'r'], ['#esNav [data-act=reglages]', 11, 'r']]);"""},
 {"nom": "c02-page", "js": """await nav('planning'); await pill('Jalons'); await haut();
const R = marquer([['.es-fil', 1, 'l'], ['.es-tete h1', 2, 'l'], ['.es-pills', 3, 'l'], ['[data-act=es-edit]', 4, 'tl']]);"""},
 {"nom": "c03-aller-a", "js": """await nav('sante'); await ds({act: 'es-palette'}, 500); const i = $('#esPalInput'); i.value = 'risq'; i.dispatchEvent(new Event('input', {bubbles: true})); await w(500);
const R = marquer([['#esPalInput', 1, 'l']]); window.__apres = () => $('#esPalInput')?.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));"""},
 {"nom": "c04-portefeuille", "js": """await fermer(); await nav('projets'); await ds({act: 'pf-vue', id: 'cartes'}); await haut();
const R = marquer([['#subtabs', 1, 'l', 2], ['button::Nouveau projet', 2, 'tl'], ['button::Ajouter un projet', 3, 'tl'], [X('[data-act=ouvrir-projet]', 'Portail'), 4, 'tl']]);"""},
 {"nom": "c05-pf-frise", "js": """await nav('projets'); await ds({act: 'pf-vue', id: 'frise'}); await haut();
const R = marquer([['[data-act=pl-pfperiode]', 1, 'tl'], ['[data-graphe]', 2, 'tl']]);"""},
 {"nom": "c06-pf-rapport", "js": """await nav('projets'); await ds({act: 'pf-vue', id: 'rapport'}); await haut(); const R = [];"""},
 {"nom": "c07-assistant", "sel": "#modal", "marge": 20, "vp": [1280, 1000], "js": """await nav('projets'); await ds({act: 'pf-vue', id: 'cartes'}); await clic(btn('Nouveau projet'), 800);
const R = marquer([[$('#modal .modal-body input'), 1, 'l']]); window.__apres = () => $('#modal [data-act=close-modal]')?.click();"""},
 {"nom": "c08-aujourdhui", "js": """await fermer(); await nav('aujourdhui'); await haut(); const R = [];"""},
 {"nom": "c09-reglages", "vp": [1280, 900], "js": """await ds({act: 'reglages'}); await haut(); const R = [];"""},
 {"nom": "c10-quoi-de-neuf", "sel": "#modal", "marge": 20, "vp": [1280, 1000], "js": """await ds({act: 'nouveautes'}, 800); const R = []; window.__apres = () => $('#modal [data-act=close-modal]')?.click();"""},
]
json.dump(L, open(os.path.join(H, "lot_a.json"), "w", encoding="utf-8"), ensure_ascii=False)
