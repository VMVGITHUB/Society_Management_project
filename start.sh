#!/bin/bash
# SocietyPro — one-command startup
set -e

GREEN='\033[0;32m' BLUE='\033[0;34m' YELLOW='\033[1;33m' RED='\033[0;31m' NC='\033[0m'

# ── Absolute path of this script's directory ──────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo -e "${BLUE}"
echo "  ╔══════════════════════════════════════╗"
echo "  ║       SocietyPro — Starting...       ║"
echo "  ╚══════════════════════════════════════╝"
echo -e "${NC}"
echo -e "  Project folder: ${SCRIPT_DIR}"
echo ""

# ── 1. Check Python ───────────────────────────────────────────────────────────
if ! command -v python3 &>/dev/null; then
  echo "❌  Python 3 not found. Install from https://python.org"; exit 1
fi
echo -e "${GREEN}✅  Python $(python3 --version)${NC}"

# ── 2. Install dependencies ───────────────────────────────────────────────────
echo -e "${BLUE}📦  Installing Python packages...${NC}"
python3 -m pip install flask PyJWT PyYAML --quiet 2>/dev/null \
  || python3 -m pip install flask PyJWT PyYAML --quiet --break-system-packages
echo -e "${GREEN}✅  Packages ready${NC}"

# ── 3. Get local IP ───────────────────────────────────────────────────────────
if [[ "$OSTYPE" == "darwin"* ]]; then
  LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null \
    || ipconfig getifaddr en1 2>/dev/null \
    || echo "localhost")
else
  LOCAL_IP=$(hostname -I 2>/dev/null | awk '{print $1}' || echo "localhost")
fi

# ── 4. Kill any old SocietyPro server ────────────────────────────────────────
pkill -f "python3.*app.py" 2>/dev/null || true
sleep 1

# ── 5. Find a free port ───────────────────────────────────────────────────────
find_free_port() {
  for port in 5000 8080 8888 9000 3001; do
    if ! lsof -i ":$port" &>/dev/null; then
      echo $port; return
    fi
  done
  echo 9999
}

PORT=$(find_free_port)

if [[ "$PORT" != "5000" ]]; then
  echo -e "${YELLOW}⚠️   Port 5000 is in use (likely macOS AirPlay Receiver).${NC}"
  echo -e "${YELLOW}    Using port ${PORT} instead.${NC}"
  echo -e "${YELLOW}    To free port 5000: System Settings → General → AirDrop & Handoff → disable AirPlay Receiver${NC}"
  echo ""
fi

# ── 6. Patch config.yaml to use the chosen port ──────────────────────────────
CONFIG="${SCRIPT_DIR}/config.yaml"
# Update port in config
python3 -c "
import yaml, sys
with open('${CONFIG}') as f: c = yaml.safe_load(f)
c['app']['port'] = ${PORT}
with open('${CONFIG}', 'w') as f: yaml.dump(c, f, default_flow_style=False)
print('Config port set to ${PORT}')
"

# ── 7. Start backend ──────────────────────────────────────────────────────────
echo -e "${BLUE}🚀  Starting backend on port ${PORT}...${NC}"
DB_PATH="${SCRIPT_DIR}/societypro.db" \
CONFIG_PATH="${SCRIPT_DIR}/config.yaml" \
  python3 "${SCRIPT_DIR}/backend/app.py" > /tmp/societypro.log 2>&1 &

SERVER_PID=$!
echo "    Server PID: $SERVER_PID"
sleep 4

# ── 8. Verify server is up ────────────────────────────────────────────────────
RESP=$(curl -s --max-time 5 "http://localhost:${PORT}/api/auth/send-otp" \
  -X POST -H "Content-Type: application/json" \
  -d '{"mobile":"9999000001"}' 2>/dev/null || echo "")

if echo "$RESP" | grep -q "dev_otp"; then
  OTP=$(echo "$RESP" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['dev_otp'])" 2>/dev/null)
  echo -e "${GREEN}✅  Server is running! (OTP for 9999000001: ${OTP})${NC}"
else
  echo -e "${RED}❌  Server failed. Log:${NC}"
  cat /tmp/societypro.log
  exit 1
fi

# ── 9. Auto-patch mobile API URL ──────────────────────────────────────────────
MOBILE_CLIENT="${SCRIPT_DIR}/mobile/src/api/client.ts"
if [[ -f "$MOBILE_CLIENT" ]]; then
  # Reset any previous patch first
  sed -i.bak "s|const MANUAL_URL = 'http://[^']*'|const MANUAL_URL = ''|g" "$MOBILE_CLIENT" 2>/dev/null || true
  # Apply new patch
  sed -i.bak "s|const MANUAL_URL = ''|const MANUAL_URL = 'http://${LOCAL_IP}:${PORT}'|g" "$MOBILE_CLIENT"
  echo -e "${GREEN}✅  Mobile API URL set → http://${LOCAL_IP}:${PORT}${NC}"
fi

# ── 10. Print connection info ─────────────────────────────────────────────────
echo ""
echo -e "${YELLOW}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${YELLOW}║                SocietyPro is LIVE! 🎉                     ║${NC}"
echo -e "${YELLOW}╠════════════════════════════════════════════════════════════╣${NC}"
echo -e "${YELLOW}║                                                            ║${NC}"
echo -e "${YELLOW}║  🌐  Web App — open in your browser:                       ║${NC}"
echo -e "${YELLOW}║      http://localhost:${PORT}                               ║${NC}"
echo -e "${YELLOW}║      http://${LOCAL_IP}:${PORT}  ← phone on same WiFi      ║${NC}"
echo -e "${YELLOW}║                                                            ║${NC}"
echo -e "${YELLOW}║  📱  Expo Go (new terminal tab):                           ║${NC}"
echo -e "${YELLOW}║      cd mobile && npm install && npx expo start --lan      ║${NC}"
echo -e "${YELLOW}║                                                            ║${NC}"
echo -e "${YELLOW}║  🔑  Demo Logins (OTP prints in THIS terminal):            ║${NC}"
echo -e "${YELLOW}║      9999000000  Super Admin                               ║${NC}"
echo -e "${YELLOW}║      9999000001  Society Admin                             ║${NC}"
echo -e "${YELLOW}║      9999000002  Owner  (Flat A-101)                       ║${NC}"
echo -e "${YELLOW}║      9999000006  Tenant (Flat A-201)                       ║${NC}"
echo -e "${YELLOW}║      9999000008  Guard  (Main Gate)                        ║${NC}"
echo -e "${YELLOW}║                                                            ║${NC}"
echo -e "${YELLOW}║  🛑  To stop:  kill ${SERVER_PID}                              ║${NC}"
echo -e "${YELLOW}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${BLUE}Watching logs (Ctrl+C to stop server)...${NC}"
echo ""
tail -f /tmp/societypro.log

echo -e "${BLUE}"
echo "  ╔══════════════════════════════════════╗"
echo "  ║       SocietyPro — Starting...       ║"
echo "  ╚══════════════════════════════════════╝"
echo -e "${NC}"
echo -e "  Project folder: ${SCRIPT_DIR}"
echo ""

# ── 1. Check Python ──────────────────────────────────────────────────────────
if ! command -v python3 &>/dev/null; then
  echo "❌  Python 3 not found. Install from https://python.org"; exit 1
fi
echo -e "${GREEN}✅  Python $(python3 --version)${NC}"

# ── 2. Install dependencies ───────────────────────────────────────────────────
echo -e "${BLUE}📦  Installing Python packages...${NC}"
python3 -m pip install flask PyJWT PyYAML --quiet 2>/dev/null \
  || python3 -m pip install flask PyJWT PyYAML --quiet --break-system-packages
echo -e "${GREEN}✅  Packages ready${NC}"

# ── 3. Get local IP ───────────────────────────────────────────────────────────
if [[ "$OSTYPE" == "darwin"* ]]; then
  LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null \
    || ipconfig getifaddr en1 2>/dev/null \
    || echo "localhost")
else
  LOCAL_IP=$(hostname -I 2>/dev/null | awk '{print $1}' || echo "localhost")
fi

# ── 4. Kill any old server ────────────────────────────────────────────────────
pkill -f "python3.*app.py" 2>/dev/null || true
sleep 1

# ── 5. Start backend with ABSOLUTE paths ─────────────────────────────────────
echo -e "${BLUE}🚀  Starting backend server...${NC}"
DB_PATH="${SCRIPT_DIR}/societypro.db" \
CONFIG_PATH="${SCRIPT_DIR}/config.yaml" \
  python3 "${SCRIPT_DIR}/backend/app.py" > /tmp/societypro.log 2>&1 &

SERVER_PID=$!
echo "    Server PID: $SERVER_PID"
sleep 4

# ── 6. Verify server is up ────────────────────────────────────────────────────
RESP=$(curl -s --max-time 5 http://localhost:5000/api/auth/send-otp \
  -X POST -H "Content-Type: application/json" \
  -d '{"mobile":"9999000001"}' 2>/dev/null || echo "")

if echo "$RESP" | grep -q "dev_otp"; then
  OTP=$(echo "$RESP" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['dev_otp'])" 2>/dev/null || echo "check terminal")
  echo -e "${GREEN}✅  Server is running! (Test OTP for 9999000001: ${OTP})${NC}"
else
  echo "❌  Server failed. Log output:"
  cat /tmp/societypro.log
  exit 1
fi

# ── 7. Auto-patch mobile API URL ──────────────────────────────────────────────
MOBILE_CLIENT="${SCRIPT_DIR}/mobile/src/api/client.ts"
if [[ -f "$MOBILE_CLIENT" && "$LOCAL_IP" != "localhost" ]]; then
  sed -i.bak "s|const MANUAL_URL = ''|const MANUAL_URL = 'http://${LOCAL_IP}:5000'|g" "$MOBILE_CLIENT"
  echo -e "${GREEN}✅  Mobile API URL set → http://${LOCAL_IP}:5000${NC}"
fi

# ── 8. Print connection info ──────────────────────────────────────────────────
echo ""
echo -e "${YELLOW}╔════════════════════════════════════════════════════════╗${NC}"
echo -e "${YELLOW}║              SocietyPro is LIVE! 🎉                   ║${NC}"
echo -e "${YELLOW}╠════════════════════════════════════════════════════════╣${NC}"
echo -e "${YELLOW}║                                                        ║${NC}"
echo -e "${YELLOW}║  🌐  Web App (open in browser):                        ║${NC}"
echo -e "${YELLOW}║      http://localhost:5000                             ║${NC}"
echo -e "${YELLOW}║      http://${LOCAL_IP}:5000  ← on phone (WiFi)        ║${NC}"
echo -e "${YELLOW}║                                                        ║${NC}"
echo -e "${YELLOW}║  📱  Mobile app (Expo Go) — run in a new terminal:     ║${NC}"
echo -e "${YELLOW}║      cd mobile && npm install && npx expo start --lan  ║${NC}"
echo -e "${YELLOW}║                                                        ║${NC}"
echo -e "${YELLOW}║  🔑  Demo Logins (OTP prints right here):              ║${NC}"
echo -e "${YELLOW}║      9999000000  Super Admin (all access)              ║${NC}"
echo -e "${YELLOW}║      9999000001  Society Admin                         ║${NC}"
echo -e "${YELLOW}║      9999000002  Owner  (Flat A-101)                   ║${NC}"
echo -e "${YELLOW}║      9999000006  Tenant (Flat A-201)                   ║${NC}"
echo -e "${YELLOW}║      9999000008  Guard  (Main Gate)                    ║${NC}"
echo -e "${YELLOW}║                                                        ║${NC}"
echo -e "${YELLOW}║  📋  View logs:  tail -f /tmp/societypro.log           ║${NC}"
echo -e "${YELLOW}║  🛑  Stop server: kill ${SERVER_PID}                        ║${NC}"
echo -e "${YELLOW}╚════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${BLUE}Watching server logs (Ctrl+C to stop)...${NC}"
echo ""
tail -f /tmp/societypro.log
