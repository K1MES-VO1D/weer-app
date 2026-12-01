#!/data/data/com.termux/files/usr/bin/bash
# Installeert en host de weer-app in Termux op http://localhost:8080
#   curl -fsSL https://raw.githubusercontent.com/K1MES-VO1D/weer-app/main/termux-install.sh | bash
# Optioneel: UNSPLASH_KEY=... PORT=8080 bash termux-install.sh
set -euo pipefail

REPO="https://github.com/K1MES-VO1D/weer-app.git"
DIR="$HOME/weer-app"

if [ -z "${PREFIX:-}" ] || [ ! -d "$PREFIX" ]; then
  echo "Dit script is bedoeld voor Termux."; exit 1
fi

# poort: opgegeven > eerder geïnstalleerd > 8080
if [ -z "${PORT:-}" ] && [ -f "$PREFIX/bin/weer-start" ]; then
  PORT=$(grep -o 'PORT:-[0-9]*' "$PREFIX/bin/weer-start" | head -1 | cut -d- -f2 || true)
fi
PORT="${PORT:-8080}"

install_wrappers() {
  # weer-start: houdt de CPU wakker en serveert de app (zonder cache)
  cat > "$PREFIX/bin/weer-start" <<EOF
#!$PREFIX/bin/bash
PORT="\${PORT:-$PORT}"
termux-wake-lock 2>/dev/null || true
echo "Weer-app draait op http://localhost:\$PORT  (Ctrl+C om te stoppen)"
exec python "$DIR/serve.py" "\$PORT"
EOF
  # weer-update: haalt de nieuwste versie op
  cat > "$PREFIX/bin/weer-update" <<EOF
#!$PREFIX/bin/bash
exec bash "$DIR/update.sh"
EOF
  chmod +x "$PREFIX/bin/weer-start" "$PREFIX/bin/weer-update"

  # Automatisch starten na reboot als Termux:Boot is geïnstalleerd
  mkdir -p "$HOME/.termux/boot"
  cat > "$HOME/.termux/boot/weer-app" <<EOF
#!$PREFIX/bin/bash
termux-wake-lock
nohup weer-start >/dev/null 2>&1 &
EOF
  chmod +x "$HOME/.termux/boot/weer-app"
}

if [ "${1:-}" = "--wrappers-only" ]; then
  install_wrappers
  exit 0
fi

echo "==> Pakketten installeren"
pkg update -y
pkg install -y git python termux-api

if [ -d "$DIR/.git" ]; then
  echo "==> Bijwerken"
  # lokale config.js (Unsplash-key) behouden
  KEEP=$(mktemp); cp "$DIR/www/config.js" "$KEEP" 2>/dev/null || : > "$KEEP"
  git -C "$DIR" fetch --depth 1 origin main
  git -C "$DIR" reset --hard origin/main
  [ -s "$KEEP" ] && cp "$KEEP" "$DIR/www/config.js"
  rm -f "$KEEP"
else
  echo "==> Downloaden"
  git clone --depth 1 "$REPO" "$DIR"
fi
[ -f "$DIR/www/config.js" ] || cp "$DIR/www/config.example.js" "$DIR/www/config.js"

if [ -n "${UNSPLASH_KEY:-}" ]; then
  printf 'window.CONFIG = { UNSPLASH_KEY: "%s" };\n' "$UNSPLASH_KEY" > "$DIR/www/config.js"
fi

install_wrappers

echo
echo "Klaar! Start met:  weer-start      Bijwerken met:  weer-update"
echo "Open daarna in je browser: http://localhost:$PORT"
echo "Tip: 'Toevoegen aan startscherm' in Chrome geeft je een app-icoon."
