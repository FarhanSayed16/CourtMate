# CourtMate (Lite Version) — Complete Backend Implementation Plan

> **Scope:** Node.js + Express.js + MongoDB (Mongoose) REST Backend  
> **Aligned With:** [CourtMate_Final_Plan_Lite.md](../CourtMate_Final_Plan_Lite.md) (3 Collections · 6 Route/Controller Modules · 2 Middleware Modules · 1 Domain Utility · 23 Endpoints)  
> **Objective:** Keep the Lite architecture lean enough to complete cleanly in ~8 days, while ensuring every file, validation rule, security guard, and edge case is properly designed and easy to explain to your professor—without code snippets.

---

## 1. Architectural Overview & Module Division

CourtMate Lite uses a **single-server, 4-layer MVC-style REST architecture** where Express serves both `/api/*` JSON endpoints and the static `client/` AngularJS frontend.

### Request Pipeline Flow
- **Incoming Request** → Global Security & Parsing Middleware (`helmet`, `cors`, JSON body parser, `morgan`) → Domain Router (`/api/auth`, `/api/profile`, `/api/courts`, `/api/owner`, `/api/bookings`, `/api/admin`) → Auth & Role Guards (`protect`, `authorize`, `approvedOwner`) → Controller Logic → Shared Utilities & Mongoose Models → MongoDB Atlas → Standard JSON Envelope (`success`, `data`/`message`).
- Unknown `/api/*` routes fall into a dedicated JSON `404` handler; forwarded/thrown errors converge in a centralized `errorHandler.js` middleware.

### How Features Are Divided (Modules & Logical Services)
Rather than creating redundant one-line `services/` wrappers on the backend, Lite divides responsibilities cleanly into **6 functional modules** (Route + Controller pairs), **1 shared domain utility** (`slots.js`), and **2 infrastructure layers** (`config/` and `middleware/`):

| Layer / Module | Owned Files | Responsibility |
|---|---|---|
| **App Bootstrap & Config** | `app.js`, `config/db.js` | Env verification, MongoDB Atlas connection, middleware ordering, static client hosting |
| **Security & Error Middleware** | `middleware/auth.js`, `middleware/errorHandler.js` | JWT verification, live DB account-status checks, RBAC, owner approval gate, error normalization |
| **Domain Utility (Slot Engine)** | `utils/slots.js` | Time-string math, slot grid generation, date/time validation, `isPast` check, regex escaping |
| **Module 1: Auth & Identity** | `authRoutes.js`, `authController.js`, `User.js` | Role-whitelisted registration, bcrypt hashing, login, JWT issuance, current-user check |
| **Module 2: User Profile** | `profileRoutes.js`, `profileController.js` | Viewing and whitelisted updating of `name` and `phone` |
| **Module 3: Court Discovery** | `courtRoutes.js`, `courtController.js`, `Court.js` | Active court filtering, distinct cities aggregation, detail lookup, live date slot availability |
| **Module 4: Booking Engine** | `bookingRoutes.js`, `bookingController.js`, `Booking.js` | Atomic slot booking, server-side pricing, court snapshots, `409` duplicate lock, cancellation |
| **Module 5: Owner Operations** | `ownerRoutes.js`, `ownerController.js` | Owner-scoped court CRUD, operating-hours validation, owner booking feed |
| **Module 6: Admin Governance** | `adminRoutes.js`, `adminController.js` | User directory, owner approval, block/unblock toggle, court `isActive` toggle, parallel stats |

---

## 2. Complete Backend Folder & File Structure

```text
courtmate/
├── server/
│   ├── app.js                         # Express bootstrap, middleware pipeline, API mounts, API 404, static client, error handler
│   ├── config/
│   │   └── db.js                      # MongoDB Atlas connection and fail-fast startup exit
│   ├── models/
│   │   ├── User.js                    # User schema, select:false passwordHash, role/status enums, matchPassword method
│   │   ├── Court.js                   # Court + embedded venue schema, hours/slotDuration, {sport, city, isActive} index
│   │   └── Booking.js                 # Booking schema, snapshot fields, unique partial index for double-booking lock
│   ├── middleware/
│   │   ├── auth.js                    # protect (JWT + live status check), authorize (RBAC), approvedOwner (active gate)
│   │   └── errorHandler.js            # ValidationError, CastError, Duplicate 11000, SyntaxError, and 500 JSON translator
│   ├── utils/
│   │   └── slots.js                   # Slot generator, validDate, validTime, isPast, escapeRegex
│   ├── routes/
│   │   ├── authRoutes.js              # /api/auth/* (3 endpoints)
│   │   ├── profileRoutes.js           # /api/profile/* (2 endpoints)
│   │   ├── courtRoutes.js             # /api/courts/* (4 endpoints; /cities ordered before /:id)
│   │   ├── ownerRoutes.js             # /api/owner/* (5 endpoints)
│   │   ├── bookingRoutes.js           # /api/bookings/* (3 endpoints)
│   │   └── adminRoutes.js             # /api/admin/* (6 endpoints)
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── profileController.js
│   │   ├── courtController.js
│   │   ├── ownerController.js
│   │   ├── bookingController.js
│   │   └── adminController.js
│   └── seed/
│       └── seed.js                    # Idempotent reset, index sync, realistic demo dataset
├── client/                            # Static AngularJS frontend served by Express
├── postman/
│   └── CourtMate.postman_collection.json
├── docs/
├── .env
├── .env.example
├── .gitignore
└── package.json
```

---

## 3. File-by-File Specification

### 3.1 Root Configuration
- **`package.json`**: Production dependencies (`express`, `mongoose`, `dotenv`, `cors`, `helmet`, `morgan`, `bcryptjs`, `jsonwebtoken`), dev dependency (`nodemon`), scripts (`start`, `dev`, `seed`).
- **`.env.example` & `.env`**: Defines `PORT=5000`, `MONGO_URI`, `JWT_SECRET`, and `TZ=Asia/Kolkata` (ensuring `isPast` matches Indian wall-clock time across local and cloud servers).
- **`.gitignore`**: Ignores `node_modules/`, `.env`, logs, and OS artifacts.

### 3.2 Bootstrap & Database Connection
- **`server/app.js`**:
  - Loads `.env` and validates `MONGO_URI` and `JWT_SECRET` on startup.
  - Connects to MongoDB via `config/db.js`.
  - Applies `helmet` (with CSP disabled/configured for CDN frontend assets), `cors`, `express.json()` with payload limit, and `morgan('dev')`.
  - Mounts all 6 API routers under `/api/*`.
  - Registers a `/api/*` 404 fallback returning `{ success: false, message }` JSON instead of HTML.
  - Serves `client/` statically and mounts `errorHandler.js` last.
- **`server/config/db.js`**: Connects Mongoose to `MONGO_URI`, logs status, and exits with code `1` on startup connection failure.

### 3.3 Models (`server/models/` — 3 Collections)
- **`User.js`**: `name` (required, trimmed), `email` (required, unique, lowercased, trimmed), `passwordHash` (required, `select: false`), `phone` (trimmed), `role` (`player | owner | admin`, default `player`), `status` (`active | pending | blocked`, default `active`), timestamps, plus `matchPassword` instance method.
- **`Court.js`**: `owner` (ref `User`), `name` (required), `sport` (required 8-value enum), embedded venue (`venueName`, `address`, `city`, `description`, `amenities`, `image`), `pricePerHour` (>= 0), `openTime` (`"06:00"`), `closeTime` (`"22:00"`), `slotDuration` (`30 | 60 | 90 | 120`, default `60`), `isActive` (default `true`), timestamps, plus compound index `{ sport: 1, city: 1, isActive: 1 }`.
- **`Booking.js`**: `player` (ref `User`), `court` (ref `Court`), `owner` (ref `User`), immutable snapshot fields (`courtName`, `venueName`, `city`, `sport`), `date` (`"YYYY-MM-DD"`), `startTime` & `endTime` (`"HH:mm"`), `price`, `status` (`confirmed | cancelled`, default `confirmed`), timestamps.
  - **Unique Compound Partial Index**: `{ court: 1, date: 1, startTime: 1 }` with `partialFilterExpression: { status: 'confirmed' }`. Cancelled rows do not block rebooking.

### 3.4 Middleware (`server/middleware/`)
- **`auth.js`**:
  - `protect`: Parses `Bearer` token (`401`), verifies JWT (`401`), loads live user from DB (`401` if deleted), rejects `blocked` users immediately (`403`), attaches `req.user`.
  - `authorize(...roles)`: Verifies `req.user.role` matches allowed roles (`403` otherwise).
  - `approvedOwner`: Requires `req.user.status === 'active'` (`403` for `pending` owners trying to create or edit courts).
- **`errorHandler.js`**: Normalizes Mongoose `ValidationError` (`400`), `CastError` (`400`), duplicate key `11000` (`409`), JSON `SyntaxError` (`400`), and unexpected errors (`500`) into `{ success: false, message }`.

### 3.5 Shared Utilities (`server/utils/slots.js`)
- `"HH:mm"` ↔ minutes conversion helpers.
- `generateSlots(openTime, closeTime, duration)`: Generates `{ startTime, endTime }` windows fitting cleanly up to `closeTime`.
- `validDate(date)` & `validTime(time)`: Strict format and real-calendar/24-hour validation.
- `isPast(date, time)`: Checks if local wall-clock timestamp is `<=` current time (`TZ=Asia/Kolkata`).
- `escapeRegex(str)`: Escapes regex metacharacters before building Mongo search queries.

### 3.6 Routes & Controllers (23 Endpoints)

| # | Method | Path | Access / Guards | Controller Behavior & Key Rules |
|---|---|---|---|---|
| 1 | `POST` | `/api/auth/register` | Public | Validates fields & 6+ char password; whitelists `player` \| `owner` (never `admin`); owner starts `pending`; returns `201` + 7d JWT + clean user |
| 2 | `POST` | `/api/auth/login` | Public | Selects `+passwordHash`; returns generic `401` on bad credentials; rejects `blocked` with `403`; returns `200` + JWT |
| 3 | `GET` | `/api/auth/me` | `protect` | Returns sanitized current user (`req.user`) for live status refresh |
| 4 | `GET` | `/api/profile` | `protect` | Returns current user's profile fields |
| 5 | `PUT` | `/api/profile` | `protect` | Updates **only** whitelisted `name` and `phone` (prevents mass-assignment) |
| 6 | `GET` | `/api/courts` | Public | Lists `isActive: true` courts with `q` (regex-escaped), `sport`, `city`, and numeric `maxPrice` filters (`NaN` guarded) |
| 7 | `GET` | `/api/courts/cities` | Public | Sorted distinct cities of active courts (defined **before** `/:id`) |
| 8 | `GET` | `/api/courts/:id` | Public | Returns active court populated with owner `name`; `404` if missing or inactive |
| 9 | `GET` | `/api/courts/:id/slots` | Public | Validates `?date=YYYY-MM-DD`; combines `generateSlots`, confirmed bookings, and `!isPast` |
| 10 | `POST` | `/api/owner/courts` | `protect`, `owner`, `approvedOwner` | Whitelists fields; checks `validTime`, `closeTime > openTime`, ≥ 1 slot fits; sets `owner: req.user._id` |
| 11 | `GET` | `/api/owner/courts` | `protect`, `owner` | Lists all courts owned by current owner (active and disabled) |
| 12 | `PUT` | `/api/owner/courts/:id` | `protect`, `owner`, `approvedOwner` | Scopes by `_id` + `owner`; merges existing/updated hours & duration to validate `closeTime > openTime` before saving |
| 13 | `DELETE` | `/api/owner/courts/:id` | `protect`, `owner` | Scopes by `_id` + `owner` (`404` otherwise); existing bookings retain snapshot fields |
| 14 | `GET` | `/api/owner/bookings` | `protect`, `owner` | Lists bookings for owner's courts (optional validated `?date=`), populates player `name` & `phone` |
| 15 | `POST` | `/api/bookings` | `protect`, `player` | Validates date/time, active court, not past, exact slot match; calculates price; copies snapshots; catches `11000` → `409` |
| 16 | `GET` | `/api/bookings/my` | `protect`, `player` | Lists current player's bookings sorted descending by `date`, `startTime` |
| 17 | `PATCH` | `/api/bookings/:id/cancel` | `protect`, `player` | Verifies ownership, not already cancelled, and not past start time; sets `status = 'cancelled'` freeing the partial index |
| 18 | `GET` | `/api/admin/users` | `protect`, `admin` | Lists non-admin users filtered optionally by `role` and `status` |
| 19 | `PATCH` | `/api/admin/users/:id/approve` | `protect`, `admin` | Promotes `owner` status to `active` (`404` if missing/non-owner) |
| 20 | `PATCH` | `/api/admin/users/:id/block` | `protect`, `admin` | Ignores admin targets; toggles `blocked` ↔ (`pending` for owners, `active` for players) |
| 21 | `GET` | `/api/admin/courts` | `protect`, `admin` | Lists all courts (active + disabled) populated with owner `name` & `email` |
| 22 | `PATCH` | `/api/admin/courts/:id/toggle` | `protect`, `admin` | Flips `court.isActive` boolean without destroying booking history |
| 23 | `GET` | `/api/admin/stats` | `protect`, `admin` | Parallel `Promise.all` counts: `players`, `owners`, `pendingOwners`, `courts`, confirmed `bookings` |

---

## 4. Hardening Fixes Applied Over Raw Lite Snippets
1. **`/api/*` 404 Fallback**: Unknown API paths return JSON `404` before static fallback.
2. **Partial-Update Hours Validation**: `updateCourt` validates merged `openTime`, `closeTime`, and `slotDuration` (preventing invalid windows via partial edits).
3. **`maxPrice` & Calendar Date Guards**: Non-numeric `maxPrice` params are ignored/rejected cleanly; `validDate` checks real calendar dates.
4. **Index Sync in `seed.js`**: Runs `syncIndexes()` after clearing/seeding so the unique partial index is guaranteed active on fresh clusters.

---

## 5. Professor / Viva Summary Points
- **3 Collections vs 4**: Venue details sit inside `Court` for Lite simplicity; `Booking` keeps immutable court snapshots so history stays intact if a court is edited or removed.
- **Double-Booking Prevention**: Unique partial index on `(court, date, startTime)` where `status === 'confirmed'` handles simultaneous requests atomically at the DB level (`11000` → `409`), while cancellations release the slot.
- **Live JWT Revocation**: Stateless JWT plus a lightweight DB user lookup in `protect` guarantees blocked users lose access immediately.
- **String Scheduling + `TZ=Asia/Kolkata`**: Avoids UTC date-shift bugs on wall-clock booking slots.
