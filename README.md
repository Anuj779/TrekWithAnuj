# TrekWithAnuj

A Maharashtra trekking guide for Raigad, Rajgad and Sinhagad. Explore fort routes, inspect terrain, estimate group travel costs and keep a personal trek journal.

## Run locally

The static website and its HTML, CSS, JavaScript, fonts and map assets are in `dist/`. Run this from the repository root with Python 3.

~~~sh
python -m http.server 4175 --bind 127.0.0.1 --directory dist
~~~

Open [TrekWithAnuj](http://127.0.0.1:4175/). Use a browser with WebGL 2 for the 3D views. Opening the HTML directly from disk may block local map and module requests.

## Hosting and development

Serve the contents of `dist/` as the site root. No build step or API key is needed. The journal stays in browser storage. Group registration is closed.

The Python scripts in `tools/` include browser checks and optional data preparation utilities. With the local server running, Python Playwright and Google Chrome installed, run:

~~~sh
python tools/initiative_flow.py
python tools/gate_check.py
~~~

Some tests also use Pillow. Raw geospatial downloads, local Python packages, generated screenshots and earlier drafts are excluded. The included site already contains the processed assets.

## Data and attribution

Distances and costs are estimates. The map shows partial routes and illustrative architectural reconstructions. Check current conditions and access locally before travelling.

See [map sources and licensing](dist/assets/map/credits.txt) for OpenStreetMap and Copernicus data, [Three.js license](dist/vendor/LICENSE) and [font licenses](dist/assets/fonts/).
