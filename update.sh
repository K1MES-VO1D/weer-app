#!/usr/bin/env bash
# Werkt de weer-app bij naar de nieuwste versie (Termux: `weer-update`).
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"

BEFORE=$(git rev-parse HEAD)

# config.js (met je Unsplash-key) is lokaal en blijft behouden
CONFIG=""
if [ -f www/config.js ]; then
  CONFIG=$(mktemp)
  cp www/config.js "$CONFIG"
  git checkout -- www/config.js 2>/dev/null || true
fi

git pull --ff-only
[ -n "$CONFIG" ] && { cp "$CONFIG" www/config.js; rm -f "$CONFIG"; }

# nieuwe Unsplash-key meegegeven? Dan lokaal opslaan (wordt niet gecommit)
if [ -n "${UNSPLASH_KEY:-}" ]; then
  printf 'window.CONFIG = { UNSPLASH_KEY: "%s" };\n' "$UNSPLASH_KEY" > www/config.js
  echo "Unsplash-key opgeslagen."
fi

AFTER=$(git rev-parse HEAD)
if [ "$BEFORE" = "$AFTER" ]; then
  echo "Al up-to-date ($(git rev-parse --short HEAD))."
else
  echo "Bijgewerkt:"
  git --no-pager log --oneline "$BEFORE..$AFTER"
fi

# start-commando's opnieuw aanmaken (geen pakketten/git-stappen)
if [ -n "${PREFIX:-}" ] && [ -x "$PREFIX/bin/weer-start" ]; then
  bash termux-install.sh --wrappers-only
  echo "Herstart 'weer-start' om de nieuwe server te gebruiken; ververs daarna de pagina."
fi
