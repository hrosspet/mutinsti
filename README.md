# Mutinští

A family tree shown as the roots of an apple tree. Static pages in Czech, no server, no trackers, nothing loaded from other sites. The code comes from another family site by the same author; the two are built separately.

- `public/`: the finished site. This is the only folder to publish.
- `build/`: Python scripts that make it.
- `local/`: a copy with pictures of the entries, written by every build. Not in git and never to be published.
- `PUBLISHING.md`: hosting, and what may be public.

## Build

```
cd build
python3 build_site.py        # needs fonttools and brotli
python3 check_privacy.py     # must say "passed" before anything is published; publish.sh runs both
```

The family graph the scripts read is not in this repository, because it holds data about living people. Neither are three files in `build/`:

- `private.json`: `graph` (path to the graph folder), `root` (key of the person whose ancestors are the roots), `branches_left_to_right`, `name_line_starts_at`, `more_graphs_to_check`
- `living.json`: the people above the ground line, listed by hand
- `private_words.txt`: one word per line that must never appear in `public/`

The source branches don't contain `public/assets/living.js` either, so a copy built from them shows only the ancestors. The site to publish is the branch `gh-pages`.

## Files

| File | What it does |
|---|---|
| `build/public_data.py` | Applies the rule for who may be public |
| `build/export.py` | Turns the public ancestors into positions, places and trades |
| `build/content.py` | All texts, in Czech |
| `build/config.json` | Settings: `domain` and `contact_email` (both still empty), `fruit`: `apple` or `pear` |
| `build/sources_page.py` | Makes the page with the sources |
| `build/art.py` | Draws the wordmark, tree, fruit and favicon |
| `build/emblem.svg` | The family sign: a mill wheel and a horseshoe |
| `build/build_site.py` | Writes `public/` |
| `build/check_privacy.py` | Searches every published file for names of living people |
| `build/living.py` | Writes the people above the ground line |
| `build/publish.sh` | Builds, checks and prepares the branch `gh-pages` |
| `build/geocode.py` | Looks up village positions in OpenStreetMap |
| `build/shots.sh` | Takes screenshots for checking |
| `public/assets/roots.js` | Draws the flat roots |
| `public/assets/crown.js` | Lays out and draws the tree above the ground from `living.js`; works without that file, then without names |
| `public/assets/folk.js` | Draws the village on the horizon, the printed hem with lace, the farm fronts and the mill wheel |
| `public/assets/site.css`, `folk.css` | Colours and layout |
| `public/assets/tree.js` | The flat tree page: moving, cards, search |
| `public/assets/roots3d.js` | Draws the roots in 3D: the map is the real one, down is time |

## The page with the sources

`zdroje.html` lists every fact with its source. `build/sources_page.py` makes it from the files in `sources/out/` of the graph folder (another folder: `SOURCES_DIR=… python3 build_site.py`) and is the same file in all three family sites (hrosso.com, mutinsti.cz and the local one for Honza and Jitka): change it in one and copy it to the others. The texts are `SRC` in `content.py`.

The archives' terms don't allow publishing pictures of the entries, so `public/` has only descriptions and links (`source_pictures` in `config.json` is `false`). Every build also writes a complete copy of the site with cut-outs of the entries into `local/`, which is not in git. `check_privacy.py` and `publish.sh` stop when a cut-out gets into `public/`. In the public folder: `assets/sources.css` and `assets/sources.js` (filter by name or village, opening a person by `#id`, enlarging a picture).

`python3 sources_page.py mutinsti` in `build/` lists what the site shows and the source files don't explain.
