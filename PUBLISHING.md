# hrosso.com: what is on it and how it is published

The site is the folder `public/`. Open `public/index.html` in a browser to see it.

## Who is on it

| | Who | What is shown |
|---|---|---|
| **Below the ground line** | Direct ancestors born 100+ years ago who died 30+ years ago (with no death date: born 110+ years ago) | Name, years, village, trade, parents, 26 stories, the map, the surname list. These are the limits Czech law uses for opening registers. |
| **Above the ground line** | The people listed by hand in `build/living.json` | Name and relationships; for the living the town, for people no longer living the years of birth and death. Never a date of somebody living, an address, a photo or a note. |
| **Not on the site** | Everybody else in the family graph | Nothing. There is no hidden record of them in the files. |

`build/check_privacy.py` searches every published file for the names of all other relatives and for anything that doesn't belong, and stops if it finds something.

**Taking somebody off:** set `"show": false` for them in `build/living.json` and run `build/publish.sh push`. The names of living people are never in the source branches. They are only on the branch `gh-pages`, which always has a single commit, so they don't stay in its history.

## Publishing

`build/publish.sh` builds the site, checks it and prepares the branch `gh-pages`. `build/publish.sh push` also sends it to GitHub. GitHub Pages serves that branch.

First time only:

1. Set `contact_email` in `build/config.json`.
2. Make the repository public: Settings, General, Danger Zone. With a free account, Pages works only from a public repository.
3. Verify the domain in your account (not the repository): Settings, Pages, Add a domain, `hrosso.com`. GitHub shows a TXT record named `_github-pages-challenge-hrosspet`. Add it where the domain is registered and leave it there. It stops others from claiming the domain.
4. Run `build/publish.sh push`.
5. In the repository: Settings, Pages, Deploy from a branch, `gh-pages`, `/ (root)`. The custom domain `hrosso.com` is read from the file `CNAME`; check that it is filled in.
6. At Namecheap: Domain List, Manage, Advanced DNS. Delete the two parking records (URL Redirect for `@`, CNAME `www` to `parkingpage.namecheap.com`) and add:

   | Type | Host | Value |
   |---|---|---|
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |
   | CNAME | www | hrosspet.github.io |

   Don't add a wildcard record (`*`).
7. DNS can take up to a day. When the site opens, tick "Enforce HTTPS" in Settings, Pages.

GitHub's instructions: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site

The contact address `contact@hrosso.com` is forwarded by Namecheap for free: Advanced DNS, Mail Settings, Email Forwarding; then Domain, Redirect Email, Add Forwarder.

## When the tree grows

Rebuild the graph in `hrosso_graf`, then run `build/publish.sh push`. All numbers, roots, the map and the name list update themselves. New villages need a position first: run `python3 geocode.py`. It sends only village names to OpenStreetMap.

`build/private.json`, `build/private_words.txt`, `build/living.json` and `public/assets/living.js` stay out of the source branches. They are in `.gitignore`.
