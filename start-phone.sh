#!/usr/bin/env bash
set -e

MODE="${1:-local}"
PORT="${PORT:-3000}"
SERVER_PID=""
TUNNEL_PID=""
WAKE_LOCK_ACTIVE=0

# Safe loader for optional .env variables (only whitelisted keys, never executes shell code)
if [ -f ".env" ]; then
  while IFS='=' read -r raw_key raw_val || [ -n "$raw_key" ]; do
    key="$(echo "$raw_key" | tr -d '[:space:]')"
    case "$key" in
      PORT|PUBLIC_URL|CLOUDFLARE_TUNNEL_TOKEN)
        val="${raw_val%$'\r'}"
        val="${val#\"}"
        val="${val%\"}"
        val="${val#\'}"
        val="${val%\'}"
        if [ -z "${!key:-}" ] && [ -n "$val" ]; then
          export "$key=$val"
        fi
        ;;
    esac
  done < ".env"
  PORT="${PORT:-3000}"
fi

cleanup() {
  echo ""
  echo "Server band kiya ja raha hai..."
  if [ -n "$TUNNEL_PID" ] && kill -0 "$TUNNEL_PID" 2>/dev/null; then
    kill "$TUNNEL_PID" 2>/dev/null || true
    wait "$TUNNEL_PID" 2>/dev/null || true
  fi
  if [ -n "$SERVER_PID" ] && kill -0 "$SERVER_PID" 2>/dev/null; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
  if [ "$WAKE_LOCK_ACTIVE" -eq 1 ] && command -v termux-wake-unlock >/dev/null 2>&1; then
    termux-wake-unlock >/dev/null 2>&1 || true
  fi
}

trap cleanup EXIT INT TERM

echo "========================================="
echo "  folio360° - Android Phone Server Setup"
echo "========================================="

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js nahi mila. Termux me pehle ye command chalayein:"
  echo "  pkg update && pkg upgrade -y && pkg install nodejs-lts git -y"
  exit 1
fi

if ! [[ "$PORT" =~ ^[0-9]+$ ]] || [ "$PORT" -lt 1 ] || [ "$PORT" -gt 65535 ]; then
  echo "Galat PORT value. Default 3000 use kiya ja raha hai."
  PORT=3000
fi

if [ ! -d "node_modules" ]; then
  echo "Packages install ho rahe hain..."
  npm install --legacy-peer-deps
fi

if [ ! -d "dist" ]; then
  echo "App build ho raha hai..."
  npm run build
fi

mkdir -p data

if command -v termux-wake-lock >/dev/null 2>&1; then
  termux-wake-lock >/dev/null 2>&1 || true
  WAKE_LOCK_ACTIVE=1
fi

echo ""
echo "Server mode: $MODE"
echo "Database yahan save hoga: $(pwd)/data/folio360-db.json"
echo "Band karne ke liye Ctrl + C dabayein."
echo ""

case "$MODE" in
  local)
    echo "Same-Network Lock: ON (sirf isi Wi-Fi / Hotspot ke devices open kar sakte hain)."
    LOCAL_ONLY=true NODE_ENV=production PORT="$PORT" npx tsx server.ts &
    SERVER_PID=$!
    wait "$SERVER_PID"
    ;;

  tunnel)
    if ! command -v cloudflared >/dev/null 2>&1; then
      echo "cloudflared install nahi hai. Termux me pehle ye chalayein:"
      echo "  pkg install cloudflared -y"
      echo "Uske baad dobara chalayein: bash start-phone.sh tunnel"
      exit 1
    fi

    LOCAL_ONLY=false NODE_ENV=production PORT="$PORT" npx tsx server.ts &
    SERVER_PID=$!

    sleep 2
    echo "Dynamic IP safe Cloudflare Tunnel start ho raha hai..."
    echo "Neeche jo https://....trycloudflare.com link aaye, usse kahi se bhi kholein:"
    echo "(Phone ka IP badalne par bhi ye tunnel chalta rahega)"
    echo ""
    cloudflared tunnel --no-autoupdate --url "http://127.0.0.1:${PORT}" &
    TUNNEL_PID=$!

    wait "$SERVER_PID"
    ;;

  named)
    if ! command -v cloudflared >/dev/null 2>&1; then
      echo "cloudflared install nahi hai. Termux me pehle ye chalayein:"
      echo "  pkg install cloudflared -y"
      exit 1
    fi

    if [ -z "${CLOUDFLARE_TUNNEL_TOKEN:-}" ]; then
      echo "CLOUDFLARE_TUNNEL_TOKEN set nahi hai."
      echo "Apni .env file me CLOUDFLARE_TUNNEL_TOKEN=<token> add karein (aur chahein to PUBLIC_URL=https://aapka-domain)."
      exit 1
    fi

    LOCAL_ONLY=false NODE_ENV=production PORT="$PORT" npx tsx server.ts &
    SERVER_PID=$!

    sleep 2
    echo "Permanent Fixed-URL Cloudflare Tunnel start ho raha hai..."
    TUNNEL_TOKEN="$CLOUDFLARE_TUNNEL_TOKEN" cloudflared tunnel --no-autoupdate run &
    TUNNEL_PID=$!

    wait "$SERVER_PID"
    ;;

  *)
    echo "Available modes:"
    echo "  bash start-phone.sh         (Local Wi-Fi / Hotspot + auto dynamic IP monitor)"
    echo "  bash start-phone.sh tunnel  (Free Cloudflare Quick Tunnel - IP change par bhi chalega)"
    echo "  bash start-phone.sh named   (Permanent fixed domain via CLOUDFLARE_TUNNEL_TOKEN)"
    exit 1
    ;;
esac
