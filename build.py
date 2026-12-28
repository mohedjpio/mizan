#!/usr/bin/env python3
"""Build the single-file GitHub Pages bundle from /workspace/mizan-supabase sources."""
import os
import re
import shutil

# Repo build: reads ./src and writes ./dist, so anyone can reproduce the deployed bundle.
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
OUT = os.path.join(HERE, 'dist')

os.makedirs(OUT, exist_ok=True)

tpl = open(os.path.join(SRC, 'index.html'), encoding='utf-8').read()
css = open(os.path.join(SRC, 'css', 'app.css'), encoding='utf-8').read()
css = css.replace("url('/fonts/", "url('./").replace('url("/fonts/', 'url("./')

SCRIPTS = ['config.js', 'ui.js', 'i18n.js', 'media.js', 'filters.js', 'export.js',
           'push.js', 'notify.js', 'manager.js', 'admin.js', 'archive.js', 'backup.js', 'comments.js', 'engineer.js', 'labor.js', 'projects.js', 'app.js']

scripts = []
for name in SCRIPTS:
    scripts.append(open(os.path.join(SRC, name), encoding='utf-8').read())
bundle = '\n;\n'.join(scripts)

html = tpl.replace('<link rel="stylesheet" href="./css/app.css">',
                   '<style>\n' + css + '\n</style>')

# replace every source script tag with the single inlined bundle
for name in SCRIPTS:
    tag = '<script src="./%s"></script>\n' % name
    html = html.replace(tag, '')
    html = html.replace('<script src="./%s"></script>' % name, '')

assert '<script src="./app.js">' not in html, 'app.js tag left behind'
html = html.replace('</body>', '<script>\n' + bundle + '\n</script>\n</body>')

open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(html)

# assets
for f in ['sw.js', 'manifest.webmanifest', 'favicon.svg', 'favicon.ico', 'icon-32.png', 'icon-120.png',
          'icon-192.png', 'icon-512.png', 'icon-512-maskable.png', 'apple-touch-icon.png',
          'cairo-arabic.woff2', 'cairo-latin.woff2', 'cairo-latin-ext.woff2', '_headers', 'supabase.js']:
    src = os.path.join(SRC, f)
    if os.path.exists(src):
        shutil.copyfile(src, os.path.join(OUT, f))

print('bundle bytes:', len(html.encode('utf-8')))
