#!/usr/bin/env python3
"""Assemble src/index.html, ses scripts et commun/ en une seule page : chateau-magnon.html
commun/ est une copie de plateforme/commun (three.js, kayou3d.js, style.css) : la recopier pour profiter de ses mises à jour."""
import pathlib, re
ici = pathlib.Path(__file__).resolve().parent; src = ici / 'src'
lire = lambda n: (src / n).read_text('utf-8')
h = lire('index.html')
def script(m):
    t = lire(m[1]); assert '</script' not in t, m[1]; return '<script>\n' + t + '\n</script>'
h = re.sub(r'<script src="([^"]+)"></script>', script, h)
h = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: '<style>\n' + lire(m[1]) + '\n</style>', h)
(ici / 'chateau-magnon.html').write_text(h, 'utf-8'); print(len(h.encode()) // 1024, 'Ko')
