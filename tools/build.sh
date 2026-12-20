#!/usr/bin/env bash
# Full site build: generate the HTML, then assemble the deployable dist/ folder.
# Used as the Cloudflare Workers Builds build command: bash tools/build.sh
set -euo pipefail
cd "$(dirname "$0")/.."

PY=python
[ -x .venv/bin/python ] && PY=.venv/bin/python
command -v "$PY" >/dev/null || PY=python3

"$PY" tools/build_pages.py

# pdfs/ is deliberately not copied: catalogues are served from R2 (PDF_BASE) and exceed the 25 MiB asset limit.
rm -rf dist
mkdir -p dist
cp -R index.html 404.html products contact css js fonts images videos \
  favicon.* favicon-32.png apple-touch-icon.png \
  sitemap.xml robots.txt llms.txt _headers _redirects dist/
