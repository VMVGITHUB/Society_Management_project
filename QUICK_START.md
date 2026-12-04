# 🚀 QUICK START - Get Running in 10 Minutes

## Step 1: Prerequisites (2 minutes)

Make sure you have:
```bash
# Check Docker
docker --version          # Should show: Docker version 20.10+
docker compose version    # Should show: Docker Compose version 2.0+

# Check Python (for config verification)
python3 --version         # Should show: Python 3.8+
```

---

## Step 2: Extract Package (1 minute)

```bash
# Navigate to your SocietyPro project directory
cd /path/to/your/societypro

# Extract this package
unzip SocietyPro-Complete-Package.zip

# You should now have SocietyPro-Complete-Package/ folder
ls SocietyPro-Complete-Package/
```

---

## Step 3: Copy Files to Your Project (2 minutes)

```bash
# Copy backend files
cp SocietyPro-Complete-Package/backend/* ./backend/

# Copy config files
mkdir -p config
cp SocietyPro-Complete-Package/config/* ./config/

# Copy scripts
cp SocietyPro-Complete-Package/scripts/integrate.sh ./
chmod +x integrate.sh

# Copy docker-compose
cp SocietyPro-Complete-Package/docker-compose.prod.yml ./
```

---

## Step 4: Run Automated Integration (3 minutes)

```bash
# Run the integration script
# This will:
# - Backup your database
# - Apply migrations
# - Integrate new endpoints
# - Restart services
./integrate.sh --docker

# Watch the output - it will show progress
```

**Expected Output:**
```
═══════════════════════════════════════════════════════════════
  SocietyPro - Owner/Tenant Fixes Integration
═══════════════════════════════════════════════════════════════

[INFO] Checking prerequisites...
[SUCCESS] Prerequisites check passed
[INFO] Creating backup...
[SUCCESS] Backup created at backups/20250519_082430
[INFO] Applying database migrations...
[SUCCESS] Database migrations applied successfully
[INFO] Updating backend code...
[SUCCESS] Backend code updated
[INFO] Running integration tests...
[SUCCESS] Integration tests passed
[INFO] Deploying changes...
[SUCCESS] Deployment completed
[INFO] Verifying deployment...
[SUCCESS] Verification completed

═══════════════════════════════════════════════════════════════
✓ Integration completed successfully!
═══════════════════════════════════════════════════════════════
```

---

## Step 5: Verify Everything Works (2 minutes)

```bash
# 1. Check backend is running
curl http://localhost:5000/api/health

# Expected output:
# {"status": "healthy", "version": "2.0.0", ...}

# 2. Check new tables created
docker compose exec backend sh -c \
  "sqlite3 /data/societypro.db \"SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'rent_%'\""

# Expected output:
# rent_bills
# rent_payments

# 3. Check config API
curl http://localhost:5000/api/config/web

# Expected output:
# {"data": {"api_base_url": "http://localhost:5000", ...}}

# 4. Open web app
open http://localhost
# OR visit in browser: http://localhost
```

---

## Step 6: Test Login

```bash
# Get backend logs to see OTP
docker compose logs backend | grep OTP

# Login with demo user:
# Mobile: 9999000001 (Society Admin)
# OTP: (shown in logs above)
```

---

## ✅ You're Done!

Your SocietyPro now has:
- ✅ All owner/tenant bugs fixed
- ✅ Complete rent payment system
- ✅ Environment-specific configurations
- ✅ New API endpoints working
- ✅ Database migrations applied

---

## 🎯 Test New Features

### 1. Test Payment Restriction
```bash
# Login as tenant (9999000006)
# Try to pay maintenance
# If owner is responsible → Should see error message ✅
# If tenant is responsible → Should allow payment ✅
```

### 2. Test Visitor Approval
```bash
# Login as owner whose flat is rented
# Try to approve visitor
# Should see: "Only current resident can approve" ✅

# Login as tenant living in flat
# Approve visitor
# Should work ✅
```

### 3. Test Rent Payment
```bash
# Login as admin
# Generate rent bills: POST /api/rent/generate

# Login as tenant
# View rent bills: Should see pending bills
# Pay rent: Should get receipt number ✅
```

---

## 📱 Mobile App Setup (Optional)

If you want to use the mobile app:

```bash
cd mobile

# 1. Create environment file
cp .env.example .env.development

# 2. Find your local IP
# macOS/Linux:
ifconfig | grep "inet " | grep -v 127.0.0.1
# Windows:
ipconfig | findstr IPv4

# Example output: 192.168.1.100

# 3. Edit .env.development
nano .env.development

# Set:
EXPO_PUBLIC_API_URL=http://192.168.1.100:5000
#                          ^^^^^^^^^^^^^^ Your IP here

# 4. Install dependencies
npm install

# 5. Start mobile app
EXPO_PUBLIC_ENV=development expo start

# 6. Scan QR code with Expo Go app on your phone
```

---

## 🐛 Quick Troubleshooting

### Backend Won't Start
```bash
# Check logs
docker compose logs backend

# Common issue: Port 5000 in use
sudo lsof -i :5000
# Kill process using port or change port in docker-compose.yml
```

### Migrations Failed
```bash
# Rollback to backup
LATEST_BACKUP=$(ls -t backups/ | head -1)
docker compose exec -T backend sh -c \
  "sqlite3 /data/societypro.db" < backups/$LATEST_BACKUP/database.sql

# Try again
./integrate.sh --docker
```

### Mobile App Can't Connect
```bash
# 1. Verify backend accessible
curl http://YOUR_LOCAL_IP:5000/api/health

# 2. Both on same WiFi?
ping YOUR_LOCAL_IP

# 3. Firewall?
# macOS: System Preferences → Security → Firewall
# Allow connections on port 5000
```

---

## 📚 Next Steps

1. **Read Full Documentation**
   - `docs/README_COMPLETE_SUMMARY.md` - Complete overview
   - `docs/MOBILE_WEB_INTEGRATION_COMPLETE.md` - Mobile & web setup
   - `docs/ENVIRONMENT_CONFIGURATION_GUIDE.md` - Config details

2. **Configure for Production**
   - Edit `config/prod.conf`
   - Set up real SMS provider (MSG91/Fast2SMS)
   - Configure Razorpay for payments
   - Set up SSL certificate

3. **Deploy to Production**
   - See `docs/DEPLOYMENT_GUIDE_COMPLETE.md`
   - Docker Compose or Kubernetes

---

## 💡 Pro Tips

- ✅ **Always backup** before making changes
- ✅ **Test in development** before production
- ✅ **Check logs** if something doesn't work
- ✅ **Use the integration script** - it's safer than manual
- ✅ **Read the docs** - they have detailed solutions

---

## 🎉 Success!

You now have a fully working SocietyPro with:
- All critical bugs fixed
- Rent payment system
- Environment configurations
- Mobile & web app support
- Production-ready deployment

**Need help?** Check the docs in the `docs/` folder!
