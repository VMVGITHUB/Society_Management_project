# 🔧 SocietyPro - Environment Configuration Guide

## 📋 Overview

This guide explains how to configure SocietyPro for different environments across:
- **Backend API** (Flask)
- **Web App** (HTML/JavaScript)
- **Mobile App** (React Native/Expo)

All configurations are environment-specific with support for `dev`, `staging`, and `production`.

---

## 🗂️ Configuration Files Structure

```
societypro/
├── config/
│   ├── dev.conf              # Development config (YAML)
│   ├── prod.conf             # Production config (YAML)
│   └── staging.conf          # Staging config (optional)
│
├── backend/
│   ├── config_loader.py      # Universal config loader
│   ├── config_endpoints.py   # API endpoints for app configs
│   └── app.py                # Main Flask app
│
├── mobile/
│   ├── app.config.js         # Expo config with env support
│   ├── .env.example          # Environment template
│   ├── .env.development      # Dev environment (create from example)
│   ├── .env.staging          # Staging environment
│   └── .env.production       # Production environment
│
└── frontend/
    └── config.js             # Web app config (loaded from API)
```

---

## 🔧 Backend Configuration

### 1. Create Environment Config Files

```bash
# Development
cp config/dev.conf.example config/dev.conf

# Production
cp config/prod.conf.example config/prod.conf
```

### 2. Edit Configuration Files

**Development** (`config/dev.conf`):
```yaml
app:
  debug: true
  secret_key: dev-secret-key-change-in-production

otp:
  provider: console  # Logs OTP to console
  bypass_for_testing: true

payment:
  gateway: simulate  # No real payments in dev

redis:
  enabled: true
  password: dev_redis_password
```

**Production** (`config/prod.conf`):
```yaml
app:
  debug: false
  secret_key: ${SECRET_KEY}  # From environment variable

otp:
  provider: ${OTP_PROVIDER:-msg91}
  bypass_for_testing: false

payment:
  gateway: ${PAYMENT_GATEWAY:-razorpay}
  razorpay:
    key_id: ${RAZORPAY_KEY_ID}
    key_secret: ${RAZORPAY_KEY_SECRET}

redis:
  enabled: true
  password: ${REDIS_PASSWORD}
```

### 3. Set Environment Variables

**Development** (.env):
```bash
FLASK_ENV=development
SECRET_KEY=dev-secret-key-min-32-chars
```

**Production** (.env):
```bash
FLASK_ENV=production
SECRET_KEY=your-super-secret-production-key-min-32-chars

# SMS Provider (choose one)
OTP_PROVIDER=msg91
MSG91_AUTH_KEY=your-msg91-auth-key

# Payment Gateway
PAYMENT_GATEWAY=razorpay
RAZORPAY_KEY_ID=your-razorpay-key-id
RAZORPAY_KEY_SECRET=your-razorpay-secret

# Redis
REDIS_PASSWORD=your-redis-password

# Optional Services
SENDGRID_API_KEY=your-sendgrid-key
AWS_S3_ACCESS_KEY=your-s3-access-key
AWS_S3_SECRET_KEY=your-s3-secret-key
```

### 4. Update app.py to Use Config Loader

```python
# At the top of app.py
from config_loader import get_config

# Replace old config loading
config_loader = get_config()
CFG = config_loader.config

# Access config values
SECRET_KEY = config_loader.get('app.secret_key')
OTP_PROVIDER = config_loader.get('otp.provider', 'console')
```

---

## 📱 Mobile App Configuration

### 1. Create Environment Files

```bash
cd mobile

# Development
cp .env.example .env.development
cp .env.example .env.production
```

### 2. Configure Development Environment

Edit `.env.development`:
```bash
EXPO_PUBLIC_ENV=development
EXPO_PUBLIC_API_URL=http://192.168.1.100:5000  # Your local IP
EXPO_PUBLIC_RAZORPAY_KEY=rzp_test_DUMMY_KEY
EXPO_PUBLIC_DEBUG=true
EXPO_PUBLIC_OTP_BYPASS=true
```

**Important**: Update `192.168.1.100` to your computer's local IP address.

To find your local IP:
```bash
# macOS/Linux
ifconfig | grep "inet " | grep -v 127.0.0.1

# Windows
ipconfig | findstr IPv4
```

### 3. Configure Production Environment

Edit `.env.production`:
```bash
EXPO_PUBLIC_ENV=production
EXPO_PUBLIC_API_URL=https://api.societypro.yourdomain.com
EXPO_PUBLIC_RAZORPAY_KEY=rzp_live_YOUR_PRODUCTION_KEY
EXPO_PUBLIC_DEBUG=false
EXPO_PUBLIC_OTP_BYPASS=false
EXPO_PUBLIC_GA_ID=UA-XXXXXXXXX-X
```

### 4. Update API Client

The mobile app automatically loads config from environment:

```typescript
// src/api/client-updated.ts
import Constants from 'expo-constants';

const ENV = Constants.expoConfig?.extra?.env || 'development';
const BASE_URL = Constants.expoConfig?.extra?.apiBaseUrl;
```

### 5. Run Mobile App

```bash
# Development
EXPO_PUBLIC_ENV=development expo start

# Production build
EXPO_PUBLIC_ENV=production eas build --platform android
```

---

## 🌐 Web App Configuration

### 1. Fetch Config from API

The web app loads configuration dynamically from the backend:

```javascript
// frontend/config.js
let appConfig = null;

async function loadConfig() {
  try {
    const response = await fetch('/api/config/web');
    const data = await response.json();
    appConfig = data.data;
    return appConfig;
  } catch (error) {
    console.error('Failed to load config:', error);
    // Fallback to defaults
    appConfig = {
      api_base_url: window.location.origin,
      environment: 'production',
      payment_gateway: 'simulate',
    };
    return appConfig;
  }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  loadConfig();
});

export { appConfig, loadConfig };
```

### 2. Use Config in Web App

```javascript
// In your web app code
import { appConfig } from './config.js';

// Wait for config to load
async function initApp() {
  await loadConfig();
  
  // Now you can use config
  const apiUrl = appConfig.api_base_url;
  const razorpayKey = appConfig.razorpay_key;
  
  // Initialize Razorpay
  if (appConfig.payment_gateway === 'razorpay') {
    loadRazorpayScript(razorpayKey);
  }
}
```

---

## 🐳 Docker Configuration

### Development

```bash
# docker-compose.yml
services:
  backend:
    environment:
      - FLASK_ENV=development
    volumes:
      - ./config/dev.conf:/app/config/dev.conf:ro
```

### Production

```bash
# docker-compose.prod.yml
services:
  backend:
    environment:
      - FLASK_ENV=production
      - SECRET_KEY=${SECRET_KEY}
      - MSG91_AUTH_KEY=${MSG91_AUTH_KEY}
      - RAZORPAY_KEY_ID=${RAZORPAY_KEY_ID}
      - RAZORPAY_KEY_SECRET=${RAZORPAY_KEY_SECRET}
    volumes:
      - ./config/prod.conf:/app/config/prod.conf:ro
```

---

## ☸️ Kubernetes Configuration

### ConfigMap for Config Files

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: societypro-config
  namespace: societypro
data:
  prod.conf: |
    app:
      debug: false
      secret_key: ${SECRET_KEY}
    # ... rest of config
```

### Secrets for Sensitive Data

```bash
# Create secrets
kubectl create secret generic societypro-secrets \
  --from-literal=secret-key=$(openssl rand -hex 32) \
  --from-literal=razorpay-key-id=YOUR_KEY \
  --from-literal=razorpay-secret=YOUR_SECRET \
  --from-literal=msg91-auth-key=YOUR_KEY \
  -n societypro
```

### Deployment with Environment Variables

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: societypro-backend
spec:
  template:
    spec:
      containers:
      - name: backend
        env:
        - name: FLASK_ENV
          value: "production"
        - name: SECRET_KEY
          valueFrom:
            secretKeyRef:
              name: societypro-secrets
              key: secret-key
        - name: RAZORPAY_KEY_ID
          valueFrom:
            secretKeyRef:
              name: societypro-secrets
              key: razorpay-key-id
        volumeMounts:
        - name: config
          mountPath: /app/config
      volumes:
      - name: config
        configMap:
          name: societypro-config
```

---

## 🔒 Security Best Practices

### 1. Never Commit Secrets

Add to `.gitignore`:
```
.env
.env.*
!.env.example
config/dev.conf
config/prod.conf
config/staging.conf
google-services*.json
firebase-*.json
```

### 2. Use Strong Secrets

```bash
# Generate strong secret key
openssl rand -hex 32

# Generate random password
openssl rand -base64 32
```

### 3. Rotate Keys Regularly

- Change `SECRET_KEY` every 90 days
- Rotate API keys quarterly
- Update payment gateway credentials annually

### 4. Environment-Specific Keys

- Development: Use test/dummy keys
- Staging: Use test keys with production-like setup
- Production: Use live/production keys only

---

## 📊 Configuration Validation

### Check Current Config

```bash
# Backend config
python3 backend/config_loader.py development
python3 backend/config_loader.py production

# Mobile config
EXPO_PUBLIC_ENV=development expo config --type public

# Test API config endpoint
curl http://localhost:5000/api/config/mobile
curl http://localhost:5000/api/config/web
```

---

## 🐛 Troubleshooting

### Backend Can't Load Config

```bash
# Check file exists
ls -la config/dev.conf

# Check YAML syntax
python3 -c "import yaml; yaml.safe_load(open('config/dev.conf'))"

# Check environment variable
echo $FLASK_ENV
```

### Mobile App Can't Connect

```bash
# 1. Check API URL in .env.development
cat mobile/.env.development

# 2. Verify backend is running
curl http://192.168.1.100:5000/api/health

# 3. Check firewall allows connections
sudo ufw status

# 4. Verify mobile and backend on same network
ping 192.168.1.100
```

### Web App Config Not Loading

```bash
# 1. Check API endpoint
curl http://localhost:5000/api/config/web

# 2. Check browser console for errors
# Open DevTools → Console

# 3. Verify CORS headers
curl -H "Origin: http://localhost" -I http://localhost:5000/api/config/web
```

---

## 📝 Summary Checklist

### Backend Setup
- [ ] Created `config/dev.conf` and `config/prod.conf`
- [ ] Set environment variables in `.env`
- [ ] Updated `app.py` to use `config_loader`
- [ ] Added config API endpoints
- [ ] Tested with `python3 config_loader.py development`

### Mobile Setup
- [ ] Created `.env.development` and `.env.production`
- [ ] Updated API URL to local IP for development
- [ ] Updated `app.config.js` with environment support
- [ ] Updated API client to use environment config
- [ ] Tested with `expo start`

### Web Setup
- [ ] Created `config.js` to fetch config from API
- [ ] Updated web app to load config on init
- [ ] Tested config loading in browser

### Deployment
- [ ] Configured Docker Compose with environment files
- [ ] Created Kubernetes ConfigMaps and Secrets
- [ ] Set up CI/CD with environment-specific builds
- [ ] Verified all environments work correctly

---

## 🔗 Additional Resources

- [Backend Config Loader](./backend/config_loader.py)
- [Mobile App Config](./mobile/app.config.js)
- [Docker Compose](./docker-compose.prod.yml)
- [Kubernetes Helm Chart](./helm/societypro/)
- [Deployment Guide](./DEPLOYMENT_GUIDE_COMPLETE.md)
