#!/usr/bin/env python3
"""Assemble la plateforme dans site/ : la page, ses fichiers, et une page autonome par jeu.
Usage : construire.py [dossier des jeux]   (par défaut le dossier parent de plateforme/)"""
import base64, os, pathlib, re, shutil, sys
ici = pathlib.Path(__file__).resolve().parent
jeux = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ici.parent
site = ici / 'site'
if site.exists(): shutil.rmtree(site)
shutil.copytree(ici / 'src', site, ignore=shutil.ignore_patterns('hote.js', 'copie.js', 'vue-telephone.js'))
(site / 'jeux').mkdir()
for f in ('three.js', 'kayou3d.js'):  # le style commun, tenu dans plateforme/commun/
    shutil.copy(next(p for p in (ici / 'commun' / f, jeux / 'plateforme/commun' / f) if p.exists()), site / 'js' / f)
hote = '<script>\n' + '\n'.join((ici / f'src/js/{n}.js').read_text('utf-8') for n in ('copie', 'vue-telephone', 'hote')) + '</script>\n'

def reunir(page):
    """Met les scripts et styles voisins dans la page."""
    t = page.read_text('utf-8')
    lire = lambda n: (page.parent / n).read_text('utf-8')
    t = re.sub(r'<script src="(?!https?:)([^"]+)"></script>', lambda m: '<script>\n' + lire(m[1]) + '\n</script>', t)
    t = re.sub(r'<link rel="stylesheet" href="(?!https?:)([^"]+)">', lambda m: '<style>\n' + lire(m[1]) + '\n</style>', t)
    # polices et images voisines : le jeu devient une page autonome
    MIME = {'woff2': 'font/woff2', 'png': 'image/png', 'jpg': 'image/jpeg', 'webp': 'image/webp', 'svg': 'image/svg+xml'}
    return re.sub(r'url\((["\']?)(?!data:|https?:|#|blob:)([\w./-]+\.(\w+))\1\)', lambda m: f"url(data:{MIME[m[3]]};base64,{base64.b64encode((page.parent / m[2]).read_bytes()).decode()})", t)

commun = (ici / 'src/js/manettes.js').read_text('utf-8').strip()
def couche_commune(t, nom):
    """Chaque jeu reçoit la même couche manettes que la plateforme, même s'il n'a pas encore recopié le fichier."""
    trouves = [m for m in re.finditer(r'<script>(.*?)</script>', t, re.S) if 'function creerEntrees(' in m[1]]
    assert len(trouves) == 1, f'{nom} : couche manettes introuvable'
    m = trouves[0]; debut = m[1].index(commun[:60]); fin = m[1].index(commun[-60:]) + 60
    assert m[1][debut:fin].count('function creerEntrees(') == 1
    return t[:m.start(1) + debut] + commun + t[m.start(1) + fin:]

SOURCES = {'cache-cache': ['cache-cache/cache-cache.html', 'cache-cache/index.html'], 'esquive': ['esquive/gare-au-troupeau.html'], 'cro-macons': ['cro-macons/cro-macons.html'],
           'chateau-magnon': ['chateau-magnon/chateau-magnon.html', 'chateau-magnon/index.html'], 'ptero-squad': ['ptero-squad/ptero-squad.html', 'ptero-squad/index.html'], 'kayou': ['kayou/index.html'], 'speed-dino': ['speed-dino/speed-dino.html', 'speed-dino/index.html'], 'cro-paumes': ['cro-paumes/cro-paumes.html']}
PROPRES = {'kayou'}  # lit lui-même les manettes « standard » que la plateforme lui donne
# FIGES=dossier : reprendre tels quels les jeux déjà assemblés qui s'y trouvent (les fils de jeu écrivent en direct dans leurs sources)
figes = pathlib.Path(os.environ['FIGES']) if os.environ.get('FIGES') else None
for nom, pages in SOURCES.items():
    if figes and (figes / f'{nom}.html').exists():
        shutil.copy(figes / f'{nom}.html', site / 'jeux'); print(nom, 'figé'); continue
    page = next((jeux / p for p in pages if (jeux / p).exists()), None)
    if page is None:  # pas encore déposé : la plateforme l'annonce « Bientôt »
        c = site / 'js/catalogue.js'; t = c.read_text('utf-8'); assert f"id: '{nom}'," in t
        c.write_text(t.replace(f"id: '{nom}',", f"id: '{nom}', bientot: true,"), 'utf-8'); print(nom, 'à venir'); continue
    t = reunir(page)
    if nom not in PROPRES: t = couche_commune(t, nom)
    if nom == 'cache-cache': t = t.replace('</head>', '<style>#alerteson { display: none !important }</style>\n</head>', 1)  # la plateforme donne déjà ce conseil
    t, n = re.subn(r'<head>', lambda m: '<head>\n' + hote, t, count=1)
    assert n == 1, f'{nom} : balise <head> introuvable'
    (site / 'jeux' / f'{nom}.html').write_text(t, 'utf-8')
    print(nom, len(t) // 1024, 'Ko')
    if (page.parent / 'telephone.html').exists():  # la vue que ce jeu affiche sur les téléphones
        (site / 'jeux' / f'{nom}-telephone.html').write_text(reunir(page.parent / 'telephone.html'), 'utf-8'); print(nom, 'avec sa vue de téléphone')
