
# 🛡️ AuthVault - Full-Stack JWT Authentication & Identity System

A modern, production-grade Full-Stack Authentication and Authorization system built with **Node.js, Express, SQLite, and React (Vite)** featuring **JWT tokens, refresh token rotation, bcrypt password hashing, and Role-Based Access Control (RBAC)**.

---

## ✨ Features

### 🔐 1. Authentication & Security
- **Registration**: Full Name, Email, Password, entropy/strength validation, role assignment.
- **Login**: Credential verification against bcrypt hashes (12 salt rounds).
- **JWT Architecture**:
  - **Access Token**: Short-lived (15 minutes) Bearer token for API authorization.
  - **Refresh Token**: Long-lived (7 days) persistent token stored in SQLite for seamless session renewal.
  - **Token Revocation**: Instant server-side session invalidation upon logout or session revocation.
- **Brute Force Protection**: Stricter rate-limiting on authentication endpoints using `express-rate-limit`.
- **Security Headers**: OWASP best practices with `helmet` and custom CORS policies.

### 👥 2. Role-Based Access Control (RBAC)
- 3 Privilege Tiers: `Admin`, `Manager`, and `User`.
- Middleware guards (`verifyToken` & `requireRole(['admin', 'manager'])`).
- Client-side route guards preventing unauthorized navigation.
- Admin Console to promote/demote user roles, toggle account active status, and inspect DB logs.

### 🗄️ 3. Persistent Database (SQLite)
- Auto-migrated SQLite database (`server/data/auth.db`) with WAL mode.
- 3 normalized tables:
  - `users`: User profiles, hashed passwords, roles, status, and timestamps.
  - `refresh_tokens`: Active user sessions, user agents, IP addresses, and expiry.
  - `activity_logs`: Immutable audit trail of logins, registrations, password rotations, and role changes.
- Pre-seeded test accounts ready out of the box.

### 🎨 4. User Interface & Developer Tools
- **Glassmorphic Cyber-Slate Theme**: Rich gradients, typography (Outfit & Plus Jakarta Sans), micro-animations, and toast alerts.
- **Live JWT Countdown**: Real-time ticker showing token lifetime with one-click renewal.
- **Password Strength Analyzer**: Visual 4-stage entropy meter with real-time requirement indicators.
- **Interactive JWT Dissector**: Dissects raw JWT tokens into Header, Payload, and Signature components.
- **API Endpoint Playground**: Test protected endpoints (`/api/auth/me`, `/api/admin/stats`, etc.) with 1-click cURL generation.

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Start Full-Stack Application
```bash
npm run dev
```
- **Backend API**: `http://localhost:5000`
- **Frontend App**: `http://localhost:5173`

### 3. Run Backend Integration Tests
```bash
npm test
```

---

## 🔑 Pre-Seeded Demo Accounts

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **👑 Admin** | `admin@authvault.io` | `Admin@12345` | Full system access, User directory, Role management, DB statistics |
| **⚡ Manager** | `manager@authvault.io` | `Manager@12345` | Audit logs view, User inspection |
| **👤 User** | `user@authvault.io` | `User@12345` | Profile editing, Active sessions management, Password change |

*(You can also register brand-new accounts with any email on the registration tab)*

---

## 📁 Project Architecture

```
Internship TYasks/
├── package.json              # Monorepo root scripts (concurrent dev, test)
├── README.md                 # Complete system documentation
├── server/
│   ├── package.json          # Server dependencies (express, better-sqlite3, bcryptjs, jsonwebtoken)
│   ├── .env                  # Port and JWT secret configuration
│   ├── data/                 # SQLite database storage (auth.db)
│   ├── src/
│   │   ├── index.js          # Express app entry, security headers, rate limiting
│   │   ├── db.js             # SQLite initialization, schema migrations, and seeding
│   │   ├── middleware/
│   │   │   └── auth.js       # JWT verification, RBAC guard, activity logger
│   │   └── routes/
│   │       ├── auth.js       # Register, Login, Refresh, Logout, /me
│   │       ├── user.js       # Profile, Change-password, Sessions, Activity
│   │       └── admin.js      # User management, Role updates, System metrics
│   └── tests/
│       └── auth.test.js      # 13 automated integration tests
└── client/
    ├── package.json          # Frontend dependencies (React, Vite, Lucide)
    ├── vite.config.js        # Vite config with API proxy
    ├── index.html            # HTML entry point with Google Fonts
    └── src/
        ├── main.jsx          # React app entry with providers
        ├── App.jsx           # Master layout & view switcher
        ├── index.css         # Custom CSS design system
        ├── context/
        │   ├── AuthContext.jsx   # Auth state, JWT countdown, login/logout handlers
        │   └── ToastContext.jsx  # Notification alert provider
        ├── services/
        │   └── api.js        # API service with JWT interceptor & auto-refresh
        ├── components/
        │   ├── Navbar.jsx    # Header with role badge and token countdown
        │   ├── ProtectedRoute.jsx # Client auth & role guard
        │   └── PasswordStrengthMeter.jsx # Password entropy checker
        └── views/
            ├── AuthView.jsx          # Login/Register tabbed interface
            ├── DashboardView.jsx     # User overview & live claims card
            ├── ProfileView.jsx       # Avatar & password editor
            ├── SecurityView.jsx      # Active sessions & activity logs
            ├── AdminView.jsx         # Admin portal & user directory
            └── JwtPlaygroundView.jsx # Live JWT dissector & API tester
```

---

## 📡 API Reference

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Create user and receive tokens
- `POST /api/auth/login` - Authenticate with email/password
- `POST /api/auth/refresh` - Exchange refresh token for new access token
- `POST /api/auth/logout` - Revoke session and invalidate tokens
- `GET /api/auth/me` - Get profile for authenticated bearer token *(Protected)*

### User & Security (`/api/user`) *(Protected)*
- `PUT /api/user/profile` - Update display name, bio, avatar
- `PUT /api/user/change-password` - Rotate account password
- `GET /api/user/activity` - Fetch user's recent security logs
- `GET /api/user/sessions` - List active refresh token devices
- `DELETE /api/user/sessions/:id` - Revoke specific device session

### Administration (`/api/admin`) *(Admin/Manager Only)*
- `GET /api/admin/stats` - System-wide user and session statistics
- `GET /api/admin/users` - Directory of all users and roles
- `PATCH /api/admin/users/:id/role` - Promote or demote user role
- `PATCH /api/admin/users/:id/status` - Activate or deactivate account
- `DELETE /api/admin/users/:id` - Delete user account
- `GET /api/admin/logs` - Full system audit trail
=======
# Internhill-Full-stack-task-1

"# Internhill-Task-1-main" 
