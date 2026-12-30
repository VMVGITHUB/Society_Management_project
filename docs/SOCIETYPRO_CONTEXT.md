# SocietyPro - Complete Codebase Context

## 📋 Project Overview
**SocietyPro** is a comprehensive society/apartment management system with:
- **Backend**: Flask (Python) + SQLite
- **Frontend**: Single-page HTML application
- **Mobile**: React Native (Expo) with TypeScript
- **Authentication**: OTP-based (SMS) + JWT tokens
- **Payments**: Razorpay integration

---

## 🏗️ Architecture

### Tech Stack
```
Backend:
- Flask 3.1.0
- PyJWT 2.8.0 (JWT authentication)
- PyYAML 6.0.2 (config management)
- SQLite database (WAL mode, foreign keys enabled)

Frontend:
- Single HTML file (index.html) - 163 KB
- Served via Nginx
- Proxies /api/* to backend

Mobile (React Native):
- Expo ~50.0.14
- React Navigation (stack + bottom tabs)
- Zustand (state management)
- AsyncStorage (local persistence)
- TypeScript
```

### Deployment
```yaml
Docker Compose Setup:
- Backend container (Flask on port 5000)
- Frontend container (Nginx on port 80)
- Volumes: sp_data (SQLite), sp_logs
- Health checks enabled
```

---

## 👥 User Roles & Access Control

### Role Hierarchy
1. **SUPER_ADMIN** - Platform administrator (manages all societies)
2. **SOCIETY_ADMIN** - Society administrator (full access to their society)
3. **MANAGER** - Staff member (limited admin access)
4. **OWNER** - Flat owner (resident features + payment)
5. **TENANT** - Flat tenant (resident features + payment)
6. **GUARD** - Security guard (visitor logging only)

### Role-Based Navigation
```typescript
SUPER_ADMIN → SuperAdminNavigator
  - Platform Dashboard (all societies stats)
  - Flats, Visitors, Profile
  - Plan approval/rejection

SOCIETY_ADMIN → AdminNavigator
  - Dashboard (society stats & charts)
  - Flats Management
  - Maintenance Bills
  - Visitors
  - Feedback/Complaints
  - Announcements
  - Bank Account
  - Guards Management

OWNER/TENANT → ResidentNavigator
  - My Flat (info & bills)
  - Payment (pay maintenance)
  - Visitors
  - Complaints
  - Announcements
  - Profile

GUARD → GuardNavigator
  - Dashboard
  - Visitors List
  - Log Visitor Entry
  - Profile
```

---

## 💰 Subscription Plan System

### Feature Gates
```python
FREE Plan Features:
- flats (flat & resident management)
- visitors (visitor logging & approval)
- announcements (society announcements)
- feedback (complaints & feedback)
- guards (guard management)
- dashboard_basic
- profile

PAID Plan Features (includes all FREE features):
- maintenance (bill generation)
- payments (payment collection & receipts)
- bank_account
- payment_history
- dashboard_full (stats + charts)
- service_directory
- service_requests
- reports (future)
- bulk_sms (future)
- custom_branding (future)
- api_access (future)
```

### Plan Management Flow
1. Society starts with FREE plan (auto-created)
2. SOCIETY_ADMIN requests upgrade to PAID
3. SUPER_ADMIN reviews and approves/rejects
4. Upon approval, society unlocks PAID features
5. Decorator `@plan_required(feature)` enforces access

---

## 🗄️ Database Schema (SQLite)

### Core Tables
```sql
users - User accounts (mobile, name, email, role, fcm_token)
societies - Society details (name, address, total_flats, maintenance_due_day)
society_plans - Subscription plans per society
user_societies - User-society associations
wings - Building wings (A, B, C, etc.)
flats - Individual units (flat_number, floor, monthly_maintenance, status)
flat_owners - Owner-flat relationships
tenants - Tenant-flat relationships (with lease dates, rent)
```

### Maintenance & Payments
```sql
maintenance_bills - Monthly bills (base_amount, penalty, due_date, status)
payments - Payment records (receipt_number, pg_order_id, payment_method)
society_bank_accounts - Society's bank account details (masked)
```

### Visitor Management
```sql
visitor_logs - Entry/exit logs (visitor_name, mobile, vehicle, purpose, status)
guards - Guard roster (employee_id, shift, gate_assigned)
```

### Communication
```sql
feedbacks - Complaints/suggestions (category, priority, status, rating)
announcements - Society notices (title, content, category, is_pinned)
```

### Service Provider System
```sql
service_providers - Directory (electrician, plumber, etc.)
  - verification_status: PENDING, APPROVED, REJECTED
  - rating_avg, rating_count
  - auto_flag (fraud detection)
provider_society_links - Society-specific approvals
service_requests - Appointment bookings (PENDING → CONFIRMED → COMPLETED)
service_ratings - User ratings (POSITIVE, NEGATIVE, NEUTRAL)
```

### Expense Tracking
```sql
society_expenses - Monthly expenses by category
  - category: MAINTENANCE, UTILITIES, STAFF_SALARY, REPAIRS, etc.
  - vendor, invoice_number, payment_mode
```

---

## 🔐 Authentication Flow

### OTP-Based Login
```python
1. POST /api/auth/send-otp
   - Input: {"mobile": "9999000001"}
   - Generates 6-digit OTP
   - Stores in-memory with 5-min expiry
   - Sends via SMS (MSG91/Fast2SMS/console)
   - Returns dev_otp for testing

2. POST /api/auth/verify-otp
   - Input: {"mobile": "9999000001", "otp": "123456"}
   - Validates OTP
   - Creates/updates user record
   - Returns JWT token + user details
   
3. Subsequent requests
   - Header: Authorization: Bearer <token>
   - Token contains: {sub: user_id, role: role, exp: expiry}
   - Expires after 24 hours (configurable)
```

### Demo Users (First-Time Setup)
```
9999000001 → Society Admin (Marigold Apartments)
9999000002 → Suresh Mehta (Owner, A-101)
9999000003 → Priya Sharma (Owner, A-201)
9999000008 → Ramesh Yadav (Guard)
```

---

## 📡 API Endpoints (60+ routes)

### Authentication
```
POST /api/auth/send-otp
POST /api/auth/verify-otp
GET  /api/auth/me (auth_required)
PUT  /api/auth/profile (auth_required)
```

### Dashboard
```
GET  /api/dashboard/stats (auth_required, plan_required)
```

### Societies
```
GET    /api/societies (admin_only)
POST   /api/societies (super_only)
GET    /api/societies/<sid>
PUT    /api/societies/<sid> (admin_only)
POST   /api/societies/<sid>/wings (admin_only)
```

### Flats & Residents
```
GET    /api/flats
GET    /api/flats/<fid>
POST   /api/flats (admin_only)
PUT    /api/flats/<fid> (admin_only)
POST   /api/owners (admin_only)
POST   /api/tenants (admin_only)
```

### Maintenance & Payments
```
GET    /api/maintenance/bills (plan_required: maintenance)
POST   /api/maintenance/generate (admin_only, plan_required)
POST   /api/maintenance/bills/<bid>/pay (plan_required: payments)
POST   /api/maintenance/apply-penalties (admin_only)
POST   /api/payments/initiate (plan_required: payments)
POST   /api/payments/confirm (plan_required: payments)
GET    /api/payments/history (plan_required: payment_history)
```

### Bank Account
```
GET    /api/bank/<sid> (plan_required: bank_account)
POST   /api/bank (admin_only, plan_required)
```

### Visitors
```
GET    /api/visitors (auth_required)
POST   /api/visitors (auth_required)
PUT    /api/visitors/<vid>/approve (auth_required)
PUT    /api/visitors/<vid>/reject (auth_required)
PUT    /api/visitors/<vid>/exit (auth_required)
PUT    /api/visitors/<vid>/extend (auth_required)
```

### Feedback/Complaints
```
GET    /api/feedbacks
POST   /api/feedbacks
PUT    /api/feedbacks/<fid>/assign (admin_only)
PUT    /api/feedbacks/<fid>/resolve (admin_only)
POST   /api/feedbacks/<fid>/rate
```

### Announcements
```
GET    /api/announcements
POST   /api/announcements (admin_only)
PUT    /api/announcements/<aid> (admin_only)
DELETE /api/announcements/<aid> (admin_only)
```

### Guards
```
GET    /api/guards (admin_only)
POST   /api/guards (admin_only)
PUT    /api/guards/<gid> (admin_only)
DELETE /api/guards/<gid> (admin_only)
```

### Service Providers
```
GET    /api/services/categories
GET    /api/services/providers (plan_required: service_directory)
POST   /api/services/providers (auth_required)
PUT    /api/services/providers/<pid>/approve (admin_only)
PUT    /api/services/providers/<pid>/reject (admin_only)
PUT    /api/services/providers/<pid>/block (admin_only)
PUT    /api/services/providers/<pid>/unblock (admin_only)
GET    /api/services/requests (plan_required: service_requests)
POST   /api/services/requests (plan_required)
PUT    /api/services/requests/<rid>/confirm
PUT    /api/services/requests/<rid>/complete
PUT    /api/services/requests/<rid>/cancel
POST   /api/services/requests/<rid>/rate
GET    /api/services/stats
```

### Expenses
```
GET    /api/expenses (admin_only)
GET    /api/expenses/summary (admin_only)
POST   /api/expenses (admin_only)
PUT    /api/expenses/<eid> (admin_only)
DELETE /api/expenses/<eid> (admin_only)
GET    /api/expenses/categories
```

### Plan Management
```
GET    /api/plans/features
GET    /api/plans/<sid>
POST   /api/plans/<sid>/request (admin_only)
PUT    /api/plans/<sid>/approve (super_only)
PUT    /api/plans/<sid>/reject (super_only)
PUT    /api/plans/<sid>/cancel (admin_only)
```

### Super Admin
```
GET    /api/superadmin/stats (super_only)
GET    /api/superadmin/users (super_only)
PUT    /api/superadmin/users/<uid>/role (super_only)
PUT    /api/superadmin/users/<uid>/toggle (super_only)
PUT    /api/superadmin/societies/<sid>/toggle (super_only)
```

### Chat/Support
```
POST   /api/chat (auth_required)
```

---

## 🎨 Mobile App Structure

### State Management (Zustand)
```typescript
authStore:
- token: string | null
- user: User | null
- isAuthenticated: boolean
- isLoading: boolean
- login(mobile, otp)
- logout()
- updateProfile(data)
- init() - restores session from AsyncStorage
```

### API Client
```typescript
BASE_URL: http://localhost:5000 (configurable via .env)

api.get(endpoint, params?)
api.post(endpoint, data)
api.put(endpoint, data)
api.delete(endpoint)

All requests include:
- Authorization: Bearer <token>
- Automatic token refresh on 401
- Error handling with user-friendly messages
```

### UI Components
```typescript
Colors - Consistent color scheme
  - primary: #1a237e
  - admin: #c62828
  - owner: #00796b
  - tenant: #5e35b1
  - guard: #558b2f
  - white, bg, text, text2, text3, border

Card - Container with shadow
Badge - Status indicator
Button - Primary/secondary buttons
Input - Text input with label
Picker - Dropdown selector
```

### Screen Breakdown
```
LoginScreen - OTP-based authentication
ProfileScreen - User profile edit

Admin Screens:
- AdminDashboard - Stats, charts, quick actions
- FlatsScreen - List/add/edit flats & residents
- MaintenanceScreen - Generate bills, view payments
- VisitorsScreen - Approve/reject visitors
- FeedbackScreen - Manage complaints
- AnnouncementsScreen - Post notices
- BankScreen - Bank account setup
- GuardsScreen - Guard roster management

Owner/Tenant Screens:
- OwnerHome - Flat info, pending bills
- PaymentScreen - Pay maintenance online

Guard Screens:
- GuardDashboard - Today's visitor stats
- LogVisitorScreen - Quick visitor entry form

SuperAdmin:
- SuperAdminDashboard - Platform-wide stats
- Society toggles, user role changes
```

---

## ⚙️ Configuration (config.yaml)

### Key Settings
```yaml
app:
  secret_key: "change-this-in-production-min-32-chars"
  timezone: Asia/Kolkata

jwt:
  access_token_expiry_hours: 24
  refresh_token_expiry_days: 30

otp:
  provider: console | msg91 | fast2sms | twilio
  expiry_minutes: 5
  length: 6
  max_attempts: 3

payment:
  gateway: simulate | razorpay
  processing_fee_pct: 1.5
  yearly_discount_pct: 10.0
  currency: INR

features:
  penalty_pct: 2.0
  auto_penalty_after_days: 10
  visitor_approval_sms: false
  visitor_approval_push: false
  email_receipts: false
```

### Environment Variables
```
SECRET_KEY
MSG91_AUTH_KEY
RAZORPAY_KEY_ID
RAZORPAY_SECRET
DB_PATH
CONFIG_PATH
```

---

## 🚀 Startup & Demo Data

### First-Time Database Init
The `init_db()` function creates:
- Default SUPER_ADMIN user
- Sample society "Marigold Apartments"
- 2 wings (A, B) with 6 floors each
- 12 flats with sample residents
- 1 guard, announcements, visitors

### Running the App
```bash
# Via Docker Compose (recommended)
docker compose up --build

# Access:
# Web: http://localhost
# API: http://localhost/api/...
# Direct backend: http://localhost:5000

# Mobile App (separate terminal)
cd mobile
npm install
npm start (or npm run android/ios)
```

---

## 🔍 Key Business Logic

### Maintenance Bill Generation
```python
1. Admin triggers POST /api/maintenance/generate
2. For each flat in society:
   - Check if bill exists for bill_month
   - Calculate base_amount from flat.monthly_maintenance
   - Set due_date (society.maintenance_due_day)
   - Create bill with status=PENDING
3. Returns count of bills generated
```

### Penalty Application
```python
1. Admin triggers POST /api/maintenance/apply-penalties
2. Find all PENDING bills where due_date < today
3. For each overdue bill:
   - Calculate days_overdue
   - If days_overdue >= auto_penalty_after_days:
     - penalty = base_amount × (penalty_pct / 100)
     - Update penalty_amount, total_amount
4. Returns count of penalties applied
```

### Payment Flow (Razorpay)
```python
1. User initiates payment
   POST /api/payments/initiate
   - Creates Razorpay order
   - Returns order_id, amount, key

2. Frontend opens Razorpay checkout
   - User completes payment

3. POST /api/payments/confirm
   - Verifies signature
   - Updates bill status to PAID
   - Creates payment record with receipt_number
   - Returns receipt details
```

### Service Provider Fraud Detection
```python
Auto-flag system:
- If rating_count >= 10 AND positive_count < 30%:
  - Set auto_flag = 1
  - BLOCKED from new requests
  - Needs admin review
```

---

## 🎯 Common User Workflows

### Resident Pays Maintenance
```
1. Login → Dashboard shows "Pending: ₹3,500"
2. Tap "Pay Now" → PaymentScreen
3. Select bill, choose payment method
4. Razorpay checkout → complete payment
5. Success → Receipt generated (RCP-XXX-YYYYMMDD-NNNNNN)
6. Bill status changes to PAID
```

### Admin Generates Monthly Bills
```
1. Login → Dashboard
2. Tap "Maintenance" → MaintenanceScreen
3. Select month (e.g., "2024-05")
4. Tap "Generate Bills"
5. System creates bills for all active flats
6. Bills appear with status "PENDING"
```

### Guard Logs Visitor
```
1. Login → GuardDashboard
2. Tap "Log Entry"
3. Enter: name, mobile, flat, purpose
4. Select visit_type (GUEST, DELIVERY, etc.)
5. Submit → status = PENDING
6. Resident receives notification to approve/reject
```

### Society Admin Requests Paid Plan
```
1. Login → Dashboard shows "FREE Plan"
2. Settings → "Upgrade to PAID"
3. Request sent to SUPER_ADMIN
4. SUPER_ADMIN reviews → Approve/Reject
5. On approval: current_plan = "PAID"
6. Maintenance, Payments features unlocked
```

---

## 📊 Key Metrics & Stats

### Dashboard Stats (SOCIETY_ADMIN)
```python
- total_flats
- occupied_flats
- vacant_flats
- total_residents (owners + tenants)
- pending_bills (count)
- pending_payments (sum)
- collected_this_month (sum)
- pending_visitors (count)
- open_feedbacks (count)
- active_guards (count)
```

### Super Admin Stats
```python
- total_societies
- active_societies
- total_users
- active_users
- pending_plan_requests
- paid_societies_count
```

---

## 🛡️ Security Features

### Input Validation
```python
- Mobile: 10 digits, numeric only
- OTP: 6 digits
- Email: basic format check
- SQL injection: parameterized queries
- XSS: Flask auto-escapes templates
```

### Authorization Layers
```python
1. @auth_required - Valid JWT token
2. @admin_only - SOCIETY_ADMIN or SUPER_ADMIN
3. @staff_only - SOCIETY_ADMIN, SUPER_ADMIN, MANAGER
4. @super_only - SUPER_ADMIN only
5. @plan_required(feature) - Feature access gate
```

### Data Protection
```python
- Bank account numbers masked: ••••1234
- Passwords: Not stored (OTP-based auth)
- Tokens: HTTP-only (mobile uses AsyncStorage)
- CORS: Configured for specific origins
```

---

## 🐛 Known Issues / TODO

### Current Limitations
1. Email notifications not implemented (placeholders exist)
2. Firebase push notifications disabled by default
3. SMS provider requires external API keys
4. Payment gateway in simulate mode for dev
5. Redis not used (OTP stored in-memory)
6. File uploads (service provider docs) not implemented
7. Bulk SMS feature marked as "future"
8. Financial reports not built yet

### Future Enhancements
- Multi-society support for residents (same user in 2 societies)
- Document management (PDFs, images)
- Advanced analytics & charts
- WhatsApp integration for OTP
- Automated rent collection reminders
- Vehicle parking management
- Amenity booking (gym, hall, pool)
- Expense approval workflow

---

## 📁 File Structure Summary

```
SocietyPro_Complete/
├── backend/
│   ├── app.py (1760 lines - entire API logic)
│   ├── requirements.txt
│   ├── Dockerfile
│   └── static/
│       └── index.html (frontend SPA)
├── frontend/
│   ├── index.html (same as backend/static/)
│   └── nginx.conf
├── mobile/
│   ├── App.tsx (navigation setup)
│   ├── package.json
│   ├── app.json
│   └── src/
│       ├── api/client.ts
│       ├── store/authStore.ts
│       ├── types/index.ts
│       ├── components/UI.tsx
│       └── screens/
│           ├── auth/LoginScreen.tsx
│           ├── admin/
│           ├── owner/
│           ├── guard/
│           └── ProfileScreen.tsx
├── docker-compose.yml
├── config.yaml
├── start.sh (Linux startup script)
└── Documentation/
    ├── DEPLOYMENT_GUIDE.md
    ├── SocietyPro_User_Manual.pdf
    ├── SocietyPro_Marketing_Brochure.pdf
    └── SocietyPro_Complete_Deployment_Guide.pdf
```

---

## 🔧 Development Tips

### Adding a New Feature
1. Update `PLAN_FEATURES` if premium feature
2. Add database table in `init_db()` schema
3. Create API endpoint in `app.py`
4. Add `@plan_required(feature)` decorator
5. Create mobile screen in `src/screens/`
6. Add route in `App.tsx`

### Testing API Locally
```bash
# Send OTP
curl -X POST http://localhost:5000/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"mobile":"9999000001"}'

# Verify OTP (use dev_otp from response)
curl -X POST http://localhost:5000/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"mobile":"9999000001","otp":"123456"}'

# Use token in subsequent requests
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Common Debug Points
- OTP logs: Check backend container logs for OTP
- Token issues: Check expiry, role mismatch
- Plan access: Verify society_plans table
- Payment failures: Check RAZORPAY_KEY_ID env var

---

## 📞 Support & Contact

This is a complete society management solution with:
- ✅ Role-based access (6 user types)
- ✅ Subscription plans (FREE/PAID)
- ✅ Payment integration
- ✅ Visitor management
- ✅ Maintenance billing
- ✅ Service provider directory
- ✅ Mobile app (iOS/Android via Expo)
- ✅ Docker deployment ready

**Last Updated**: Based on code snapshot as of this review
**Total Lines of Code**: ~1760 (backend) + ~2000 (mobile) + ~163KB (frontend HTML)
