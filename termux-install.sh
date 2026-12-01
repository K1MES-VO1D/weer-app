#!/data/data/com.termux/files/usr/bin/bash
# Installeert en host de weer-app in Termux op http://localhost:8080
#   curl -fsSL https://raw.githubusercontent.com/K1MES-VO1D/weer-app/main/termux-install.sh | bash
# Optioneel: UNSPLASH_KEY=... PORT=8080 bash termux-install.sh
set -euo pipefail

REPO="https://github.com/K1MES-VO1D/weer-app.git"
DIR="$HOME/weer-app"
PORT="${PORT:-8080}"

if [ -z "${PREFIX:-}" ] || [ ! -d "$PREFIX" ]; then
  echo "Dit script is bedoeld voor Termux."; exit 1
fi

echo "==> Pakketten installeren"
pkg update -y
pkg install -y git python termux-api

if [ -d "$DIR/.git" ]; then
  echo "==> Bijwerken"
  git -C "$DIR" pull --ff-only
else
  echo "==> Downloaden"
  git clone --depth 1 "$REPO" "$DIR"
fi

if [ -n "${UNSPLASH_KEY:-}" ]; then
  printf 'window.CONFIG = { UNSPLASH_KEY: "%s" };\n' "$UNSPLASH_KEY" > "$DIR/www/config.js"
fi

# Start-commando: weer-start (houdt de CPU wakker en serveert de app)
cat > "$PREFIX/bin/weer-start" <<EOF
#!$PREFIX/bin/bash
termux-wake-lock 2>/dev/null || true
cd "$DIR/www"
echo "Weer-app draait op http://localhost:$PORT  (Ctrl+C om te stoppen)"
exec python -m http.server $PORT --bind 127.0.0.1
EOF
chmod +x "$PREFIX/bin/weer-start"

# Automatisch starten na reboot als Termux:Boot is geïnstalleerd
mkdir -p "$HOME/.termux/boot"
cat > "$HOME/.termux/boot/weer-app" <<EOF
#!$PREFIX/bin/bash
termux-wake-lock
nohup weer-start >/dev/null 2>&1 &
EOF
chmod +x "$HOME/.termux/boot/weer-app"

echo
echo "Klaar! Start met:  weer-start"
echo "Open daarna in je browser: http://localhost:$PORT"
echo "Tip: 'Toevoegen aan startscherm' in Chrome geeft je een app-icoon."
