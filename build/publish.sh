#!/bin/zsh
# Builds and checks the site and puts the contents of public/ into the branch gh-pages, always as one single commit.
#   build/publish.sh         prepares the branch on this computer only
#   build/publish.sh push    also sends it to GitHub, which publishes it
set -e; cd "${0:A:h}/.."
(cd build && python3 build_site.py)
out=$(cd build && python3 check_privacy.py) || { print -r -- "$out"; exit 1 }
print -r -- "$out"; [[ "$out" == *"STILL TO DO"* ]] && { echo "Not publishing: finish the open point above first."; exit 1 }
dir=$(git rev-parse --absolute-git-dir); idx=$(mktemp -u)
(cd public && GIT_INDEX_FILE=$idx git --git-dir="$dir" --work-tree=. add -A -f .)
tree=$(GIT_INDEX_FILE=$idx git write-tree); rm -f "$idx"
commit=$(git commit-tree "$tree" -m "hrosso.com, built from $(git rev-parse --short HEAD)")
git update-ref refs/heads/gh-pages "$commit"; echo "gh-pages is ready: $(git ls-tree -r --name-only gh-pages | wc -l | tr -d ' ') files, one commit"
if [[ "$1" == push ]]; then git push --force origin gh-pages; fi
