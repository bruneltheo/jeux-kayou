#!/usr/bin/env python3
"""Met le site assemblé dans une copie du dépôt GitHub (bruneltheo/jeux-kayou), prêt à enregistrer.
Usage : publier.py <plateforme/site> <copie du dépôt>. Ensuite : git add -A, git commit, git push. GitHub Pages sert la branche main."""
import hashlib, pathlib, re, shutil, sys
site, depot = map(pathlib.Path, sys.argv[1:3]); assert (depot / '.git').is_dir() and (site / 'index.html').exists()
for p in depot.iterdir():
    if p.name not in ('.git', '.github', 'README.md', 'sources'):  # les sources vivent dans le même dépôt : ne jamais les effacer
        shutil.rmtree(p) if p.is_dir() else p.unlink()
shutil.copytree(site, depot, dirs_exist_ok=True); (depot / '.nojekyll').touch()
marque = lambda f: hashlib.md5((depot / f).read_bytes()).hexdigest()[:8]
# Un numéro par fichier : une mise à jour arrive tout de suite, sans ancienne version gardée par le navigateur.
c = depot / 'js/catalogue.js'; c.write_text(re.sub(r"(fichier: ')(jeux/[\w-]+\.html)'", lambda m: f"{m[1]}{m[2]}?v={marque(m[2])}'", c.read_text('utf-8')), 'utf-8')
# La page qu'un jeu montre sur les téléphones a son propre numéro : elle peut changer sans que le jeu change.
pages = ', '.join(f"'{p.name}': '{marque(p.relative_to(depot))}'" for p in sorted((depot / 'jeux').glob('*-telephone.html')))
c.write_text(c.read_text('utf-8').rstrip() + f"\nconst PAGES_TELEPHONE = {{ {pages} }};\n", 'utf-8')
for n in ('index.html', 'manette.html'):
    f = depot / n; t = re.sub(r'((?:src|href)=")((?:js/)?[\w-]+\.(?:js|css))"', lambda m: f'{m[1]}{m[2]}?v={marque(m[2])}"', f.read_text('utf-8'))
    if n == 'index.html' and 'name="description"' not in t: t = t.replace('<title>', '<meta name="description" content="Huit petits jeux préhistoriques à jouer à plusieurs sur un ordinateur, avec des manettes ou son téléphone.">\n<title>', 1)
    f.write_text(t, 'utf-8')
print(sum(1 for p in depot.rglob('*') if p.is_file() and not {'.git', 'sources'} & set(p.relative_to(depot).parts)), 'fichiers')
