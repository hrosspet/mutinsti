# What is on the site and how it can be published

The site is the folder `public/`. Open `public/index.html` in a browser to see it.

## Who is on it

| | Who | What is shown |
|---|---|---|
| **Below the ground line** | Direct ancestors born 100+ years ago who died 30+ years ago (with no death date: born 110+ years ago) | Name, years, village, trade, parents, the stories, the map, the surname list, and for every fact its source with a link to the archive. These are the limits Czech law uses for opening registers. |
| **Above the ground line** | The people listed by hand in `build/living.json` | Name and relationships; for the living the town, for people no longer living the years of birth and death. Never a date of somebody living, an address, a photo or a note. |
| **Not on the site** | Everybody else in the family graph | Nothing. There is no hidden record of them in the files. |

`build/check_privacy.py` searches every published file for the names of all other relatives and for anything that doesn't belong, and stops if it finds something.

**Taking somebody off:** set `"show": false` for them in `build/living.json` and run `build/publish.sh push`. The names of living people are never in the source branches. They are only on the branch `gh-pages`, which always has a single commit, so they don't stay in its history.

## Publishing

The site is published at mutinsti.cz since 24 Dec 2026 (domain at Wedos, GitHub Pages from the branch `gh-pages` of hrosspet/mutinsti).

`build/publish.sh` builds the site, checks it and prepares the branch `gh-pages` on this computer. It refuses while the domain or the contact address is missing. `build/publish.sh push` also sends the branch to the repository `origin`, once there is one. GitHub Pages can serve it from there.

First time only:

1. Decide the domain and register it. Set `domain` and `contact_email` in `build/config.json`. Set `search_engines` to `true` if search engines may list the site.
2. Create a new repository on GitHub for this folder and add it as `origin`. With a free account, Pages works only from a public repository.
3. Verify the domain in the account (not the repository): Settings, Pages, Add a domain. GitHub shows a TXT record. Add it where the domain is registered and leave it there. It stops others from claiming the domain.
4. Run `build/publish.sh push`.
5. In the repository: Settings, Pages, Deploy from a branch, `gh-pages`, `/ (root)`. The custom domain is read from the file `CNAME`, which the build writes from `domain`; check that it is filled in.
6. Where the domain is registered, delete any parking records and add:

   | Type | Host | Value |
   |---|---|---|
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |
   | CNAME | www | the account's address, `<account>.github.io` |

   Don't add a wildcard record (`*`).
7. DNS can take up to a day. When the site opens, tick "Enforce HTTPS" in Settings, Pages.

GitHub's instructions: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site

## When the tree grows

Rebuild the graph in `hrosso_graf`, then run `build/publish.sh push`. All numbers, roots, the map and the name list update themselves. New villages need a position first: run `python3 geocode.py`. It sends only village names to OpenStreetMap.

`build/private.json`, `build/private_words.txt`, `build/living.json` and `public/assets/living.js` stay out of the source branches. They are in `.gitignore`.
