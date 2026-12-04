# SocietyPro — Complete Deployment Guide

**Version 1.0 | April 2026**

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Project Structure](#project-structure)
3. [LOCAL — Web App (Mac / Linux)](#local--web-app-mac--linux)
4. [LOCAL — Web App (Windows)](#local--web-app-windows)
5. [LOCAL — Mobile App (Expo Go)](#local--mobile-app-expo-go)
6. [PRODUCTION — Docker Compose](#production--docker-compose)
7. [PRODUCTION — Enable HTTPS](#production--enable-https)
8. [PRODUCTION — Mobile App (Play Store)](#production--mobile-app-play-store)
9. [Configuration Reference](#configuration-reference)
10. [Verification Checklist](#verification-checklist)
11. [Maintenance Commands](#maintenance-commands)
12. [Troubleshooting](#troubleshooting)

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Python | 3.9+ | https://python.org |
| Docker | 24+ | https://docker.com |
| Docker Compose | v2+ | included with Docker Desktop |
| Node.js | 18+ | https://nodejs.org |
| Expo Go app | Latest | Play Store / App Store |
| Git | Any | https://git-scm.com |

---

## Project Structure

```
societypro-final/
├── backend/
│   ├── app.py              ← Flask API (75 routes)
│   ├── Dockerfile          ← Production image (Gunicorn)
│   ├── requirements.txt
│   └── static/
│       └── index.html      ← Bundled web SPA
├── frontend/
│   ├── index.html          ← Web app (served by nginx in prod)
│   └── nginx.conf          ← Nginx config
├── mobile/
│   ├── App.tsx             ← React Native entry point
│   ├── app.json            ← Expo config (bundle ID, icons)
│   ├── eas.json            ← EAS build profiles
│   ├── package.json
│   └── src/
│       ├── api/client.ts   ← API URL config ← EDIT THIS
│       ├── store/
│       ├── screens/        ← All role screens
│       └── components/
├── config.yaml             ← OTP, payment, app settings
├── docker-compose.yml      ← Production stack
├── .env.example            ← Environment variables template
├── start.sh                ← Local start (Mac/Linux)
└── start.bat               ← Local start (Windows)
```

---

## LOCAL — Web App (Mac / Linux)

### One-command start

```bash
# Step 1: Unzip
unzip societypro-final.zip
cd societypro-final

# Step 2: Start (installs deps automatically)
bash start.sh
```

The script will:
- Install Flask, PyJWT, PyYAML automatically via pip
- Detect your local IP address
- Find a free port (5000 → 8080 → 8888 if 5000 is busy)
- Start the Flask server
- Print the URL and demo login credentials
- Show OTPs live as you log in

**Access the app:**
```
Browser (your Mac):  http://localhost:5000
Browser (your phone, same WiFi):  http://192.168.X.X:5000
```

**Login — OTP appears in this terminal:**
```
9999000000  Super Admin
9999000001  Society Admin (Rajesh Agarwal)
9999000002  Owner — Flat A-101
9999000006  Tenant — Flat A-201
9999000008  Guard — Main Gate
```

### Manual start (without script)

```bash
cd societypro-final/backend

pip install flask PyJWT PyYAML

DB_PATH=../societypro.db \
CONFIG_PATH=../config.yaml \
python3 app.py
```

### macOS AirPlay conflict (port 5000 busy)

macOS uses port 5000 for AirPlay Receiver. The `start.sh` script auto-switches to 8080.

To free port 5000 permanently:
```
System Settings → General → AirDrop & Handoff → AirPlay Receiver → OFF
```

---

## LOCAL — Web App (Windows)

```bat
REM Step 1: Unzip societypro-final.zip
REM Step 2: Double-click start.bat  OR run in Command Prompt:

cd societypro-final
start.bat
```

The script:
- Installs Python packages
- Detects your IP (shown as `IPv4 Address`)
- Starts the server
- Opens browser automatically

**Access:** `http://localhost:5000` or `http://YOUR_IP:5000` on your phone.

---

## LOCAL — Mobile App (Expo Go)

### Prerequisites
```bash
# Install Node.js 18+ first, then:
npm install -g expo-cli
```

Install **Expo Go** on your phone:
- Android: Play Store → search "Expo Go"
- iPhone: App Store → search "Expo Go"

### Start mobile app

> ⚠️ Backend must be running first (bash start.sh in another terminal)

```bash
# Terminal 1 — Backend
cd societypro-final
bash start.sh
# Note the IP: "Running on http://192.168.1.33:5000"

# Terminal 2 — Mobile App
cd societypro-final/mobile
npm install
npx expo start --lan
```

**Scan the QR code** shown in Terminal 2 with Expo Go app.

The mobile app auto-detects your server IP via Expo Go's host detection.

### If phone can't connect to server

**Option A — Use tunnel** (bypasses WiFi/firewall completely):
```bash
npx expo start --tunnel
```

**Option B — Set IP manually:**

Edit `mobile/src/api/client.ts`:
```typescript
// Line 20 — change to your machine's IP
const MANUAL_URL = 'http://192.168.1.33:5000';
```
Then restart: `npx expo start --lan`

### Role-based navigation (what each role sees)

| Role | Bottom Tabs | Press to navigate |
|------|------------|-------------------|
| Super Admin | Platform · Flats · Visitors · Profile | Additional: Feedback, Guards, Bank, Expenses |
| Society Admin | Dashboard · Flats · Bills · Visitors · Profile | Additional: Feedback, Announcements, Guards, Bank |
| Owner / Tenant | Home · Pay · Visitors · Complaints · Profile | Additional: Announcements, Service Booking |
| Guard | Dashboard · Visitors · Log Entry · Profile | — |

---

## PRODUCTION — Docker Compose

### Step 1 — Get a VPS

Recommended providers (₹500–2000/month):
- **Hostinger KVM 2** — cheapest, works great
- **DigitalOcean Droplet** — $6/mo, excellent reliability
- **AWS Lightsail** — $5/mo
- **Hetzner** — best price/performance in Europe

Minimum specs: **1 vCPU, 1 GB RAM, Ubuntu 22.04 LTS**

### Step 2 — Upload files to server

```bash
# From your local machine:
scp societypro-production.zip root@YOUR_VPS_IP:/opt/

# SSH into server:
ssh root@YOUR_VPS_IP

# Unzip:
cd /opt
unzip societypro-production.zip
cd societypro-production
```

### Step 3 — Configure environment

```bash
cp .env.example .env
nano .env
```

**Fill these in .env:**

```bash
# REQUIRED — generate with python3 -c "import secrets; print(secrets.token_hex(32))"
SECRET_KEY=your_random_32_char_secret_here

# OTP — pick ONE provider
MSG91_AUTH_KEY=your_msg91_key           # OR
FAST2SMS_API_KEY=your_fast2sms_key

# Payments
RAZORPAY_KEY_ID=rzp_live_XXXXXXXXXXXX
RAZORPAY_SECRET=your_razorpay_secret

# AI Chatbot (optional — works offline without this)
ANTHROPIC_API_KEY=sk-ant-api03-...

# Gunicorn workers (2 × CPU cores)
WORKERS=2
```

### Step 4 — Deploy

```bash
bash deploy.sh
```

This automatically:
1. Installs Docker if not present
2. Validates your `.env` is configured
3. Builds the backend Docker image (Gunicorn)
4. Starts nginx + backend containers
5. Waits for health checks to pass
6. Prints the live URL

**What runs after deploy:**

```
societypro_nginx    → listens on :80 and :443
                      serves frontend static files
                      proxies /api/* to backend

societypro_backend  → Gunicorn (internal port 5000)
                      NOT directly exposed to internet
                      persists data in Docker volume sp_db
```

**Access:**
```
http://YOUR_VPS_IP        ← web app
http://YOUR_VPS_IP/api/   ← API
```

### Step 5 — Verify deployment

```bash
# Check all containers are running
docker compose ps

# Should show:
# societypro_backend   running (healthy)
# societypro_nginx     running (healthy)

# Test API
curl http://localhost/api/auth/send-otp \
  -X POST -H "Content-Type: application/json" \
  -d '{"mobile":"9999000001"}'
# Expected: {"success":true,"data":{"dev_otp":"XXXXXX",...}}

# See OTPs in logs
docker compose logs -f backend
```

---

## PRODUCTION — Enable HTTPS

> ⚠️ Do this AFTER your domain's DNS A record points to your VPS IP.
> DNS propagation takes 5–60 minutes.

### Point your domain to VPS

In your domain registrar (GoDaddy, Namecheap, etc.):
```
Type: A
Name: @  (or societypro)
Value: YOUR_VPS_IP
TTL: 300
```

### Run SSL setup

```bash
bash scripts/setup-ssl.sh yourdomain.com admin@yourdomain.com
```

This:
1. Installs certbot
2. Verifies your DNS is pointing to this server
3. Obtains a free Let's Encrypt SSL certificate
4. Activates the HTTPS nginx config (port 443)
5. Sets up HTTP → HTTPS redirect
6. Adds a cron job to auto-renew every 60 days

**After SSL setup:**
```
https://yourdomain.com        ← HTTPS (main)
http://yourdomain.com         ← auto-redirects to HTTPS
```

---

## PRODUCTION — Mobile App (Play Store)

### Step 1 — Set up Expo account

```bash
# Install EAS CLI
npm install -g eas-cli

# Login / create account at expo.dev
eas login
```

### Step 2 — Create project on expo.dev

1. Go to https://expo.dev → Create new project
2. Name it `societypro`
3. Copy the **Project ID** (looks like: `abc123-...`)

### Step 3 — Update configuration files

**Update `mobile/app.json`:**
```json
{
  "expo": {
    "extra": {
      "eas": {
        "projectId": "YOUR_PROJECT_ID_FROM_EXPO_DEV"
      }
    }
  }
}
```

**Update `mobile/src/api/client.ts`:**
```typescript
// Line 20 — set your production server URL
const MANUAL_URL = 'https://yourdomain.com';
// OR for HTTP production:
const MANUAL_URL = 'http://YOUR_VPS_IP';
```

### Step 4 — Firebase (for push notifications)

1. Go to https://console.firebase.google.com
2. Create project → Add Android app
3. Package name: `com.societypro.app`
4. Download `google-services.json`
5. Place in `mobile/google-services.json`

> Skip Firebase if you don't need push notifications — the app works without it.

### Step 5 — Configure EAS build

```bash
cd mobile
eas build:configure
```

### Step 6 — Build APK for testing (sideload / QR install)

```bash
# Preview build — generates .apk file you can share directly
eas build --platform android --profile preview
```

Download the `.apk` from the link printed, share it, and install directly on Android.

### Step 7 — Build AAB for Play Store

```bash
# Production build — generates .aab for Google Play Console
eas build --platform android --profile production
```

### Step 8 — Submit to Play Store

**Option A — Manual upload:**
1. Download the `.aab` file from the EAS build link
2. Go to https://play.google.com/console
3. Create new app → Internal testing → Upload the `.aab`

**Option B — EAS Submit (automatic):**
```bash
# Download your Google Play service account key first:
# Play Console → Setup → API access → Create service account
# Save the JSON as google-play-service-account.json

eas submit --platform android
```

### Play Store requirements checklist

- [ ] App icon: 512×512 PNG (already in `assets/icon.png`)
- [ ] Feature graphic: 1024×500 PNG (create separately)
- [ ] Screenshots: min 2 phone screenshots (take from Expo Go)
- [ ] Short description: 80 chars max
- [ ] Full description: 4000 chars max
- [ ] Privacy Policy URL: required (create a simple page on your site)
- [ ] Target age: 13+ (All audiences)
- [ ] Content rating questionnaire: fill in Play Console

---

## Configuration Reference

### config.yaml — Key Settings

```yaml
app:
  port: 5000
  secret_key: OVERRIDE_VIA_ENV  # set SECRET_KEY in .env

otp:
  provider: console   # console | msg91 | fast2sms | twilio
  expiry_minutes: 5
  length: 6
  msg91:
    auth_key: ""      # set MSG91_AUTH_KEY in .env
  fast2sms:
    api_key: ""       # set FAST2SMS_API_KEY in .env

payment:
  gateway: simulate   # simulate | razorpay | payu
  processing_fee_pct: 1.5
  yearly_discount_pct: 10.0
  razorpay:
    key_id: ""        # set RAZORPAY_KEY_ID in .env
    key_secret: ""    # set RAZORPAY_SECRET in .env

features:
  penalty_pct: 2.0    # % late fee applied to overdue bills
```

### OTP Providers Comparison

| Provider | Cost | DLT Required | Setup |
|----------|------|-------------|-------|
| MSG91 | ₹0.15/SMS | Yes (India) | msg91.com |
| Fast2SMS | ₹0.20/SMS | No (dev) | fast2sms.com |
| Twilio | $0.008/SMS | No | twilio.com |
| Console | Free | No | Dev/testing only |

### Payment Gateways

| Gateway | Fee | Setup |
|---------|-----|-------|
| Razorpay | 2% + ₹2 per transaction | dashboard.razorpay.com |
| PayU | 2% per transaction | payu.in |
| Simulate | Free | Testing only — always succeeds |

---

## Verification Checklist

### Local Web App
- [ ] `bash start.sh` runs without errors
- [ ] Browser opens `http://localhost:5000` — login screen shows
- [ ] Login with `9999000001` — OTP appears in terminal
- [ ] Admin dashboard loads with 7 flats, chart, stats
- [ ] Login with `9999000002` (Owner) — Flat A-101 shown
- [ ] Login with `9999000008` (Guard) — Guard dashboard shown

### Local Mobile App
- [ ] `npm install` in mobile/ completes without errors
- [ ] `npx expo start --lan` shows QR code
- [ ] Expo Go scans QR and loads SocietyPro
- [ ] Login with `9999000001` — OTP shows in backend terminal
- [ ] All bottom tabs navigate correctly
- [ ] Visitor approve works (status updates)

### Production Docker
- [ ] `docker compose ps` shows both containers as healthy
- [ ] `http://YOUR_VPS_IP` shows login screen
- [ ] `http://YOUR_VPS_IP/api/auth/send-otp` returns 200
- [ ] OTP appears in `docker compose logs -f backend`
- [ ] Port 5000 is NOT accessible from internet (only 80/443)
- [ ] All 5 demo users can login

### HTTPS
- [ ] `https://yourdomain.com` loads with green padlock
- [ ] `http://yourdomain.com` redirects to HTTPS (301)
- [ ] SSL certificate shows valid (not expired)
- [ ] `docker compose logs nginx` shows no errors

### Mobile Production Build
- [ ] `eas build --platform android --profile preview` succeeds
- [ ] APK installs on Android device
- [ ] App connects to production server (https://yourdomain.com)
- [ ] Login with real mobile number → SMS OTP received
- [ ] Play Store AAB build succeeds with `--profile production`

---

## Maintenance Commands

```bash
# ── View logs ──────────────────────────────────────────────────────
docker compose logs -f                    # all services
docker compose logs -f backend            # API only
docker compose logs -f nginx              # nginx only
docker compose logs --tail=100 backend    # last 100 lines

# ── Container management ───────────────────────────────────────────
docker compose ps                         # status of all containers
docker compose restart backend            # restart API (keeps DB)
docker compose restart nginx              # restart nginx
docker compose down                       # stop all
docker compose up -d                      # start all (detached)

# ── Updates ───────────────────────────────────────────────────────
bash scripts/update.sh                    # zero-downtime update

# ── Database backup ───────────────────────────────────────────────
bash scripts/backup.sh                    # manual backup now
ls backups/                               # list all backups

# ── Monitoring ────────────────────────────────────────────────────
bash scripts/monitor.sh                   # full health dashboard

# ── SSL ───────────────────────────────────────────────────────────
bash scripts/setup-ssl.sh domain.com admin@domain.com
bash scripts/renew-ssl.sh                 # manual cert renewal

# ── Scale workers (if traffic grows) ──────────────────────────────
# Edit .env: WORKERS=4
docker compose up -d --no-deps backend    # apply without downtime
```

---

## Troubleshooting

### "FileNotFoundError: config.yaml"
**Cause:** Ran `python3 backend/app.py` directly from wrong directory.
**Fix:** Always use `bash start.sh` which sets absolute paths automatically.

### Port 5000 already in use (macOS)
**Cause:** macOS AirPlay Receiver.
**Fix:** `start.sh` auto-switches to 8080. Or permanently fix:
`System Settings → General → AirDrop & Handoff → AirPlay Receiver → OFF`

### Phone can't access http://192.168.x.x:5000
**Cause:** macOS Firewall blocking incoming connections.
```bash
# Temporarily disable firewall:
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --setglobalstate off

# Re-enable after testing:
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --setglobalstate on

# Permanent fix — allow Python in Firewall:
# System Settings → Network → Firewall → Options → + → Python3 → Allow
```

### Expo Go shows "Network request failed"
**Cause:** Phone and laptop on different networks, or wrong IP.
**Fix:**
```bash
# Option 1 — use tunnel (no WiFi needed):
npx expo start --tunnel

# Option 2 — set IP manually in mobile/src/api/client.ts:
const MANUAL_URL = 'http://192.168.1.XX:5000';
```

### Docker container exits immediately
```bash
# See the error:
docker compose logs backend

# Common fixes:
# 1. SECRET_KEY not set in .env
# 2. config.yaml syntax error
# 3. Port 5000 already in use on host
```

### SSL certificate fails (certbot error)
**Cause:** DNS not yet pointing to server.
```bash
# Check DNS:
dig +short yourdomain.com

# Must return your VPS IP before running setup-ssl.sh
# Wait 5–60 min after DNS change, then retry.
```

### OTP not received (production)
1. Check `config.yaml` → `otp.provider` is set to `msg91` or `fast2sms`
2. Check `.env` → `MSG91_AUTH_KEY` is set correctly
3. Test: `docker compose logs backend` → look for OTP send errors
4. Fallback: set `otp.provider: console` → OTP shows in logs

### Maintenance/Payments show "Upgrade to PRO"
**Cause:** Society is on FREE plan.
**Fix:** Login as Society Admin → My Plan → Request Upgrade → Approve & Activate.

### EAS build fails
```bash
# Check expo account is logged in:
eas whoami

# Check project ID in app.json matches expo.dev
# Ensure google-services.json exists in mobile/

# Build with verbose logging:
eas build --platform android --profile preview --non-interactive --verbose
```

---

## Support

| Channel | Contact |
|---------|---------|
| Email | sales@societypro.app |
| Phone | +91 98XXX XXXXX |
| Website | societypro.app |
| GitHub Issues | github.com/societypro/app/issues |

---

*SocietyPro v1.0 — April 2026 | © SocietyPro Technologies Pvt. Ltd.*
