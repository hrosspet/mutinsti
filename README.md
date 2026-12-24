# hrosso.com

A family tree shown as the roots of a pear tree. Static pages in English and Czech, no server, no trackers, nothing loaded from other sites.

- `public/`: the finished site. This is the only folder to publish.
- `build/`: Python scripts that make it.
- `PUBLISHING.md`: hosting, and what may be public.

## Build

```
cd build
python3 build_site.py        # needs fonttools and brotli
python3 check_privacy.py     # must say "passed" before anything is published; publish.sh runs both
```

The family graph the scripts read is not in this repository, because it holds data about living people. Neither are three files in `build/`:

- `private.json`: `graph` (path to the graph folder), `root` (key of the youngest person), `branches_left_to_right`, `name_line_starts_at`, `more_graphs_to_check`
- `living.json`: the people above the ground line, listed by hand
- `private_words.txt`: one word per line that must never appear in `public/`

The source branches don't contain `public/assets/living.js` either, so a copy built from them shows only the ancestors. The published site is the branch `gh-pages`.

## Files

| File | What it does |
|---|---|
| `build/public_data.py` | Applies the rule for who may be public |
| `build/export.py` | Turns the public ancestors into positions, places and trades |
| `build/content.py` | All texts, English and Czech |
| `build/art.py` | Draws the wordmark, arms, tree and favicon |
| `build/build_site.py` | Writes `public/` |
| `build/check_privacy.py` | Searches every published file for names of living people |
| `build/living.py` | Writes the people above the ground line |
| `build/publish.sh` | Builds, checks and prepares the branch `gh-pages` |
| `build/geocode.py` | Looks up village positions in OpenStreetMap |
| `build/shots.sh` | Takes screenshots for checking |
| `public/assets/roots.js` | Draws the flat roots |
| `public/assets/crown.js` | Lays out and draws the pear tree above the ground from `living.js`; works without that file, then without names |
| `public/assets/tree.js` | The flat tree page: moving, cards, search |
| `public/assets/roots3d.js` | Draws the roots in 3D: the map is the real one, down is time |
