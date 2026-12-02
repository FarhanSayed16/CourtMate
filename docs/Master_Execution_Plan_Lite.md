# CourtMate (Lite Version) — Complete Master Execution Plan & Checklist

> **Purpose:** Single end-to-end execution roadmap and final verification checklist combining the full project scope, backend architecture, frontend design system, testing, documentation, and viva preparation.  
> **Scope Reference:** [CourtMate_Final_Plan_Lite.md](../CourtMate_Final_Plan_Lite.md) · [Backend_Implementation_Plan_Lite.md](./Backend_Implementation_Plan_Lite.md) · [Frontend_Implementation_Plan_Lite.md](./Frontend_Implementation_Plan_Lite.md)  
> **Project Scale:** 3 Collections · 23 REST Endpoints · 6 Backend Modules · 6 Frontend Services · 10 Controllers · 11 Views (+ 404) · 24 Execution Phases  
> **Scope Guardrail (Intentionally Excluded from Lite):** Separate `facilities` collection, pagination, owner revenue stats, `PUT /profile/password`, Multer image uploads, ratings/reviews, payments, chat/notifications, and `express-validator` / `angular-animate` dependencies.

---

## Master Progress Overview

| Part | Phases | Focus Area | Primary Outcome |
|---|---|---|---|
| **Part A** | Phases 1–3 | Foundation, MongoDB Atlas & 3 Schemas | Runnable project skeleton connected to Atlas with unique partial index |
| **Part B** | Phases 4–10 | Core Middleware, Seed, 23 REST APIs & Postman | Complete, secured, Postman-verified REST backend |
| **Part C** | Phases 11–14 | Design System, Shell, AngularJS Core & Auth UI | Responsive Emerald/Slate UI shell with working login/register & route guards |
| **Part D** | Phases 15–19 | Court Discovery, Slot Booking & 3 Role Dashboards | End-to-end browser workflows for Player, Owner, and Admin |
| **Part E** | Phases 20–24 | Concurrency QA, Polish, Docs, Demo & Viva | Submission-ready repo, diagrams, screenshots, and rehearsed live demo |

---

## PART A — FOUNDATION, ATLAS & DATA MODELS (PHASES 1–3)

### Phase 1: Repository, Project Structure & Environment Configuration
- **Sub-phase 1.1 — Folder & Git Initialization**
  - [x] Initialize Git repository at project root (`d:\CourtMate`) with clean `.gitignore` (ignoring `node_modules/`, `.env`, OS artifacts, log files).
  - [x] Create full folder tree: `server/config/`, `server/models/`, `server/middleware/`, `server/utils/`, `server/routes/`, `server/controllers/`, `server/seed/`, `client/css/`, `client/js/services/`, `client/js/controllers/`, `client/views/`, `postman/`, and `docs/screenshots/`.
- **Sub-phase 1.2 — NPM Setup & Dependencies**
  - [x] Initialize `package.json` and install production packages: `express`, `mongoose`, `dotenv`, `cors`, `helmet`, `morgan`, `bcryptjs`, `jsonwebtoken`.
  - [x] Install dev dependency: `nodemon`.
  - [x] Configure NPM scripts: `start` (`node server/app.js`), `dev` (`nodemon server/app.js`), `seed` (`node server/seed/seed.js`), `test` (`node --test server/tests/selfCheck.js`).
- **Sub-phase 1.3 — Environment Files**
  - [x] Create `.env.example` documenting `PORT=5000`, `MONGO_URI`, `JWT_SECRET`, and `TZ=Asia/Kolkata`.
  - [x] Create local `.env` (verified untracked by Git) with `PORT`, `JWT_SECRET`, `TZ=Asia/Kolkata` (replace placeholder `MONGO_URI` with your Atlas URI before seeding).
- **Phase 1 Checkpoint:** Folder tree matches structure, `npm` scripts exist, and `.env` is ignored by Git.

### Phase 2: MongoDB Atlas Setup & Database Connector
- **Sub-phase 2.1 — MongoDB Atlas Cluster Provisioning**
  - [ ] Provision Atlas free-tier cluster and create database user with read/write access on `courtmate` database.
  - [ ] Configure Network Access whitelist for local development IP (or `0.0.0.0/0` for dev/demo flexibility) and update `MONGO_URI` in `.env`.
- **Sub-phase 2.2 — Mongoose Connection Module (`server/config/db.js`)**
  - [x] Implement connection loader connecting via `process.env.MONGO_URI`.
  - [x] Log clear connection confirmation on success and terminate process with exit code `1` on startup failure.
- **Phase 2 Checkpoint:** `server/config/db.js` is built; live Atlas connection check awaits your `MONGO_URI`.

### Phase 3: Database Schema & Index Design (3 Collections)
- **Sub-phase 3.1 — `User` Model (`server/models/User.js`)**
  - [x] Define `name` (required, trimmed), `email` (required, unique, lowercase, trimmed), `passwordHash` (required, `select: false`), `phone` (trimmed).
  - [x] Define `role` enum (`player`, `owner`, `admin`; default `player`) and `status` enum (`active`, `pending`, `blocked`; default `active`) with timestamps.
  - [x] Attach `matchPassword` instance method using `bcryptjs` comparison.
- **Sub-phase 3.2 — `Court` Model (`server/models/Court.js`)**
  - [x] Define `owner` (`ObjectId` ref `User`), `name` (required), `sport` (required 8-sport enum).
  - [x] Embed venue fields directly: `venueName` (required), `address` (required), `city` (required, trimmed), `description`, `amenities` (`[String]`), `image` (URL string).
  - [x] Define pricing & scheduling: `pricePerHour` (min `0`), `openTime` (`"06:00"`), `closeTime` (`"22:00"`), `slotDuration` (`[30, 60, 90, 120]`, default `60`), `isActive` (`true`), and timestamps.
  - [x] Create compound search index `{ sport: 1, city: 1, isActive: 1 }`.
- **Sub-phase 3.3 — `Booking` Model (`server/models/Booking.js`)**
  - [x] Define `player` (ref `User`), `court` (ref `Court`), `owner` (ref `User`).
  - [x] Add immutable snapshot fields: `courtName`, `venueName`, `city`, `sport`.
  - [x] Define `date` (`"YYYY-MM-DD"`), `startTime` (`"HH:mm"`), `endTime` (`"HH:mm"`), `price` (required number), `status` (`confirmed | cancelled`, default `confirmed`), and timestamps.
  - [x] Create **unique compound partial index** on `{ court: 1, date: 1, startTime: 1 }` with `partialFilterExpression: { status: 'confirmed' }`.
- **Phase 3 Checkpoint:** All 3 models load without Mongoose schema warnings and indexes match business rules.

---

## PART B — BACKEND CORE, SEED & 23 API ENDPOINTS (PHASES 4–10)

### Phase 4: Express Entry Point, Middleware & Error Normalization
- **Sub-phase 4.1 — Centralized Error Handler (`server/middleware/errorHandler.js`)**
  - [x] Map Mongoose `ValidationError` → `400`, `CastError` → `400` (`"Invalid ID"`), duplicate key `11000` → `409`, JSON `SyntaxError` → `400`, and fallback uncaught errors → `500` in `{ success: false, message }` format.
- **Sub-phase 4.2 — Auth & Role Guards (`server/middleware/auth.js`)**
  - [x] Implement `protect`: parse `Bearer` token (`401`), verify JWT (`401`), fetch live `User` (`401` if deleted), reject `blocked` account (`403`), attach `req.user`.
  - [x] Implement `authorize(...roles)`: enforce role membership (`403`).
  - [x] Implement `approvedOwner`: reject `pending` owners with `403` (`"Your account is awaiting admin approval"`).
- **Sub-phase 4.3 — Express Server Bootstrap (`server/app.js`)**
  - [x] Load `dotenv` first and verify `MONGO_URI` and `JWT_SECRET` exist before booting.
  - [x] Register `helmet` (CSP configured/disabled for CDN scripts), `cors`, `express.json()`, and `morgan('dev')`.
  - [x] Wire all 6 API route prefixes (`/api/auth`, `/api/profile`, `/api/courts`, `/api/owner`, `/api/bookings`, `/api/admin`).
  - [x] Add `/api/*` JSON `404` fallback prior to static middleware so bad API endpoints return JSON.
  - [x] Mount `express.static` serving `client/` and attach `errorHandler.js` last.
- **Phase 4 Checkpoint:** Express boots cleanly in HTTP tests and returns JSON `404` on `/api/unknown` (live `npm run dev` with DB awaits `MONGO_URI`).

### Phase 5: Domain Utilities & Idempotent Seed Script
- **Sub-phase 5.1 — Slot, Validation & Regex Utilities (`server/utils/slots.js`)**
  - [x] Build `"HH:mm"` ↔ minutes converters and `generateSlots(openTime, closeTime, duration)`.
  - [x] Build `validDate` (strict `YYYY-MM-DD` + real calendar check) and `validTime` (24h `HH:mm` check).
  - [x] Build `isPast(date, time)` anchored to local `TZ=Asia/Kolkata`.
  - [x] Build `escapeRegex(str)` for safe search query construction.
- **Sub-phase 5.2 — Demo Seed Script (`server/seed/seed.js`)**
  - [x] Clear `User`, `Court`, and `Booking` collections safely at start of script.
  - [x] Run `syncIndexes()` on models so the partial unique index exists immediately.
  - [x] Seed 1 Admin (`admin@courtmate.com`), 2 active Owners + 1 pending Owner, 3 active Players.
  - [x] Seed 9 realistic Courts spanning 7 sports and 3 cities with image URLs and amenities.
  - [x] Seed sample past, upcoming `confirmed`, and `cancelled` Bookings.
  - [x] Run `npm run seed` against temporary local MongoDB and confirm inserted counts (`{ users: 7, courts: 9, bookings: 5 }`) — re-run against your Atlas `MONGO_URI` when configured.
- **Phase 5 Checkpoint:** `slots.js` passes all unit tests; `seed.js` verified against local MongoDB.

### Phase 6: Authentication & User Profile Module (Endpoints 1–5)
- **Sub-phase 6.1 — Auth Controller & Routes (`authRoutes.js`, `authController.js`)**
  - [x] `POST /api/auth/register`: validate required fields + 6+ char password + email format; whitelist `role` (`owner` or `player`, never `admin`); reject duplicate email (`409`); hash with 10 bcrypt rounds; set owner `pending` / player `active`; return `201` + 7-day JWT + clean user.
  - [x] `POST /api/auth/login`: lookup lowercased email with `+passwordHash`; return generic `401` on invalid credentials; return `403` for `blocked` accounts; return `200` + JWT + clean user.
  - [x] `GET /api/auth/me` (`protect`): return current sanitized `req.user`.
- **Sub-phase 6.2 — Profile Controller & Routes (`profileRoutes.js`, `profileController.js`)**
  - [x] Apply `protect` at router level.
  - [x] `GET /api/profile`: return user profile without `passwordHash`.
  - [x] `PUT /api/profile`: update **only** whitelisted `name` (non-empty) and `phone` (prevent mass-assignment of `role`/`status`).
- **Phase 6 Checkpoint:** Auth and profile controllers/routes are implemented; live DB round-trips await `MONGO_URI`.

### Phase 7: Public Court Discovery & Slot Availability Module (Endpoints 6–9)
- **Sub-phase 7.1 — Public Court Routes (`courtRoutes.js`)**
  - [x] Mount `/cities` strictly **before** `/:id` and `/:id/slots`.
- **Sub-phase 7.2 — Court Controller (`courtController.js`)**
  - [x] `GET /api/courts`: enforce `isActive: true`; apply optional `sport`, case-insensitive `city`, numeric `maxPrice` (`NaN`-guarded), and regex-escaped `q` across `name`, `venueName`, `address`, `city`.
  - [x] `GET /api/courts/cities`: return sorted distinct cities across active courts.
  - [x] `GET /api/courts/:id`: populate `owner` (`name` only); return `404` if missing or `isActive: false`.
  - [x] `GET /api/courts/:id/slots?date=`: validate `date` (`400`), check active court (`404`), query confirmed bookings, and return slots marked `available = !taken && !isPast`.
- **Phase 7 Checkpoint:** Public court discovery and slot routes/controllers are implemented.

### Phase 8: Booking & Double-Booking Prevention Engine (Endpoints 15–17)
- **Sub-phase 8.1 — Booking Routes (`bookingRoutes.js`)**
  - [x] Enforce `protect` and `authorize('player')` across all booking routes (owners and admins get `403`).
- **Sub-phase 8.2 — Booking Creation (`createBooking` in `bookingController.js`)**
  - [x] Validate `courtId`, `date` (`validDate`), `startTime` (`validTime`).
  - [x] Verify court exists & `isActive === true` (`404` otherwise); reject past slots (`400`).
  - [x] Verify `startTime` exists in `generateSlots(...)` for that court (`400` on invalid/tampered time).
  - [x] Compute `price = (pricePerHour * slotDuration) / 60` and populate snapshot fields (`courtName`, `venueName`, `city`, `sport`, `owner`).
  - [x] Catch Mongo duplicate-key `11000` and return HTTP `409 Conflict`.
- **Sub-phase 8.3 — My Bookings & Cancellation (`myBookings`, `cancelBooking`)**
  - [x] `GET /api/bookings/my`: return player's bookings sorted descending by `date` and `startTime`.
  - [x] `PATCH /api/bookings/:id/cancel`: verify `_id` + `player` ownership (`404`), block already-cancelled (`400`) and past/started slots (`400`), set `status = 'cancelled'` (releasing partial unique index).
- **Phase 8 Checkpoint:** Booking routes/controller implemented and verified against local MongoDB (`201`, `409` concurrency lock, cancel + rebook).

### Phase 9: Owner Operations Module (Endpoints 10–14)
- **Sub-phase 9.1 — Owner Routes & Approval Gate (`ownerRoutes.js`)**
  - [x] Apply `protect` + `authorize('owner')` at router level; apply `approvedOwner` to `POST /courts` and `PUT /courts/:id`.
- **Sub-phase 9.2 — Owner Court CRUD (`ownerController.js`)**
  - [x] `GET /api/owner/courts`: list all courts belonging to `req.user._id`.
  - [x] `POST /api/owner/courts`: whitelist fields, validate `validTime`, `closeTime > openTime`, and ≥ 1 slot fits (`close - open >= slotDuration`), assign `owner: req.user._id`.
  - [x] `PUT /api/owner/courts/:id`: find existing court scoped by `_id` + `owner: req.user._id` (`404`), whitelist fields, validate merged `openTime`/`closeTime`/`slotDuration`, run Mongoose validators.
  - [x] `DELETE /api/owner/courts/:id`: delete court scoped by `_id` + `owner: req.user._id` (`404`); bookings keep snapshots.
- **Sub-phase 9.3 — Owner Booking Feed (`myBookings`)**
  - [x] `GET /api/owner/bookings`: query by `owner: req.user._id` and optional validated `?date=`, populate `player` (`name`, `phone`), sort newest first.
- **Phase 9 Checkpoint:** Owner routes/controller are implemented with merged hours validation.

### Phase 10: Admin Governance Module & Postman Verification (Endpoints 18–23)
- **Sub-phase 10.1 — Admin Routes & Controller (`adminRoutes.js`, `adminController.js`)**
  - [x] Apply `protect` + `authorize('admin')` at router level.
  - [x] Implement `GET /api/admin/users` (non-admin list, optional `role`/`status` filters).
  - [x] Implement `PATCH /api/admin/users/:id/approve` (`owner` → `active`).
  - [x] Implement `PATCH /api/admin/users/:id/block` (exclude admins; toggle `blocked` ↔ `pending` for owners / `active` for players).
  - [x] Implement `GET /api/admin/courts` (populated with owner `name` & `email`) and `PATCH /api/admin/courts/:id/toggle` (flip `isActive`).
  - [x] Implement `GET /api/admin/stats` (parallel `Promise.all` counts).
- **Sub-phase 10.2 — Postman Collection & All 16 API Test Cases**
  - [x] Build `postman/CourtMate.postman_collection.json` with 6 folders, collection variables (`baseUrl`, `playerToken`, `ownerToken`, `adminToken`), and login test scripts.
  - [x] Execute and verify all 16 test cases + all 23 endpoints against temporary local MongoDB via `npm run test:integration` (`4/4` suites passed; Postman GUI collection ready in `postman/`).
- **Phase 10 Checkpoint:** All 23 endpoints verified via automated integration suite (`4/4` suites passed).

---

## PART C — FRONTEND DESIGN SYSTEM, SHELL & AUTH UI (PHASES 11–14)

### Phase 11: Design System, Color Tokens & Pure CSS3 Animations (`client/css/style.css`)
- **Sub-phase 11.1 — Semantic Theme Variables & Typography**
  - [x] Define CSS variables for Turf Emerald (`#16A34A`), Deep Forest (`#15803D`), Midnight Slate (`#0F172A`), Frost Gray (`#F8FAFC`), Court Amber (`#F59E0B`), Crimson (`#DC2626`), Mist borders (`#E2E8F0`), radii (`12px`), and shadows.
  - [x] Configure `Poppins` headings, `Inter` body text, and `tabular-nums` for prices, slots, and KPI counters.
  - [x] Style sport category accent pills (8 sports) and status badges (`confirmed`, `cancelled`, `pending`, `active`, `blocked`, `disabled`).
- **Sub-phase 11.2 — Component Styling & Pure CSS3 Motion**
  - [x] Style hero backdrop, court cards (with `16:9` thumbnail hover zoom and card lift), sticky booking console, and accessible slot buttons (Available / Selected / Booked / Past).
  - [x] Implement view-entry fade-slide animation (`220ms`), shimmer skeleton loaders, and top-right toast slide animations.
  - [x] Add `@media (prefers-reduced-motion: reduce)` rule and responsive breakpoints (`375px`, `768px`, `1280px+`).
- **Phase 11 Checkpoint:** `client/css/style.css` is complete.

### Phase 12: Application Shell, Navigation & Global Overlays (`client/index.html` + `nav.ctrl.js`)
- **Sub-phase 12.1 — HTML5 Shell & CDN Assets**
  - [x] Link Google Fonts, Bootstrap 5.3.3 CSS/JS, Bootstrap Icons 1.11.3, AngularJS 1.8.3 (`angular` + `angular-route`), `style.css`, `app.js`, 6 services, and 10 controllers.
- **Sub-phase 12.2 — Role-Aware Sticky Navbar (`nav.ctrl.js`)**
  - [x] Render dynamic navigation links for Guest, Player (`/player`), Owner (`/owner` + `pending` pill), and Admin (`/admin`), plus active route highlighting and auto-closing mobile drawer.
- **Sub-phase 12.3 — Global Overlays**
  - [x] Add top-right Bootstrap Toast container, reusable Bootstrap Confirmation Modal (for cancel/delete/block), `<main ng-view>`, and clean footer.
- **Phase 12 Checkpoint:** Shell and all referenced asset paths verified on disk.

### Phase 13: AngularJS Core Module, Route Guards & Services (`client/js/`)
- **Sub-phase 13.1 — App Config, Interceptor & Route Guards (`app.js`)**
  - [x] Register all 11 routes (`/`, `/login`, `/register`, `/courts`, `/courts/:id`, `/player`, `/owner`, `/owner/courts/new`, `/owner/courts/:id/edit`, `/admin`, `/profile`) plus `.otherwise` (`/404`).
  - [x] Implement `authInterceptor`: inject `Bearer` token and catch `401` / `Account blocked` `403` globally.
  - [x] Implement `$routeChangeStart` guard: enforce `roles`, preserve `returnUrl` when redirecting guests to `/login`, redirect logged-in users away from `/login` and `/register`, and sync session on boot via `/api/auth/me`.
- **Sub-phase 13.2 — All 6 Frontend Services (`client/js/services/`)**
  - [x] `auth.service.js`: `login`, `register`, `logout`, `refreshMe`, `getProfile`, `updateProfile`, `getUser`, `isLoggedIn`, `homePath`.
  - [x] `court.service.js`: `list(params)`, `cities()`, `get(id)`, `slots(id, date)`, `cmFallback` directive.
  - [x] `booking.service.js`: `create(body)`, `mine()`, `cancel(id)`.
  - [x] `owner.service.js`: `courts()`, `create(body)`, `update(id, body)`, `remove(id)`, `bookings(date)`.
  - [x] `admin.service.js`: `users(params)`, `approve(id)`, `block(id)`, `courts()`, `toggleCourt(id)`, `stats()`.
  - [x] `toast.service.js`: `success`, `error`, `info` toasts + reusable confirmation modal helper.
- **Phase 13 Checkpoint:** Core AngularJS module and all 6 services are implemented and syntax-checked.

### Phase 14: Landing Home & Authentication Screens
- **Sub-phase 14.1 — Home Page (`views/home.html`, `home.ctrl.js`)**
  - [x] Build hero section with quick keyword + sport search redirecting to `/courts`.
  - [x] Build 3-step "How It Works" strip, 6 featured court cards (with loading skeletons), and owner registration CTA.
- **Sub-phase 14.2 — Login & Register Pages (`views/login.html`, `views/register.html`, `auth.ctrl.js`)**
  - [x] Build Login form with password visibility toggle, inline error alert (`401`/`403`), spinner submit lock, and `returnUrl` support.
  - [x] Build Register form with visual Player vs Owner selector cards (highlighting pending-approval note for owners), phone/email/6+ password validation, and post-register redirect.
- **Phase 14 Checkpoint:** Home, Login, and Register views and controllers are implemented.

---

## PART D — FRONTEND FEATURES & ROLE WORKSPACES (PHASES 15–19)

### Phase 15: Public Court Discovery & Filtering (`views/courts.html`, `courts.ctrl.js`)
- **Sub-phase 15.1 — Search & Dropdown Filter Bar**
  - [x] Implement keyword search (`q`), Sport dropdown, dynamic City dropdown (`/api/courts/cities`), Max Price filter, and `Clear Filters` reset.
  - [x] Sync URL query parameters (`q`, `sport`) passed from Home hero search.
- **Sub-phase 15.2 — Court Card Grid & Fallbacks**
  - [x] Render responsive 3/2/1-column cards with `16:9` photo + `cmFallback` SVG graphic, sport pill, `₹/hr` badge, location, up to 3 amenity chips, operating hours, and `View Slots & Book` link.
  - [x] Show 6 shimmer skeletons while loading and empty-state reset prompt when no matches exist.
- **Phase 15 Checkpoint:** Courts discovery view and controller are implemented.

### Phase 16: Court Detail & Live Slot Booking Console (`views/court-detail.html`, `courtDetail.ctrl.js`)
- **Sub-phase 16.1 — Court Showcase Panel**
  - [x] Display breadcrumbs, large hero image (with fallback), sport badge, address, owner name, hourly price, hours, slot length, description, and full amenities list.
- **Sub-phase 16.2 — Sticky Booking Console & Slot Grid**
  - [x] Default date picker to today (`min` = today, bound as AngularJS `Date` object) and fetch `CourtService.slots(id, date)` on load and date change.
  - [x] Render status legend + responsive slot grid differentiating Available, Selected, Booked, and Past states.
- **Sub-phase 16.3 — Summary, Role Guard & `409` Conflict Recovery**
  - [x] Animate Booking Summary reveal when a slot is selected (date, `startTime – endTime`, calculated price).
  - [x] Route guests to `/login` (with `returnUrl`), show inline info alert disabling booking for Owner/Admin accounts, submit `POST /api/bookings` for Players.
  - [x] Redirect to `/player` on `201`; on `409`, display error toast and immediately re-fetch slots so the taken slot turns muted.
- **Phase 16 Checkpoint:** Court Detail view and controller are implemented.

### Phase 17: Player Dashboard & Profile Page
- **Sub-phase 17.1 — Player Dashboard (`views/player-dashboard.html`, `player.ctrl.js`)**
  - [x] Render 3 mini KPI cards (`Total`, `Upcoming Confirmed`, `Cancelled`) and `Upcoming` / `Past & Cancelled` / `All` tabs.
  - [x] Render booking table with snapshot court info, status badges, and future-only `Cancel` button triggering the Confirmation Modal.
- **Sub-phase 17.2 — User Profile (`views/profile.html`, `profile.ctrl.js`)**
  - [x] Display avatar initials, read-only Email, Role badge, and Status badge.
  - [x] Provide `name` + `phone` edit form saving via `PUT /api/profile` and updating stored user immediately.
- **Phase 17 Checkpoint:** Player Dashboard and Profile views/controllers are implemented.

### Phase 18: Owner Studio & Court Form
- **Sub-phase 18.1 — Owner Dashboard (`views/owner-dashboard.html`, `owner.ctrl.js`)**
  - [x] Call `AuthService.refreshMe()` on load so newly approved owners unlock immediately upon page refresh.
  - [x] Display prominent Amber pending-approval banner and disable `+ Add New Court` / `Edit` when `status === 'pending'`.
  - [x] Render My Courts table (showing `Active` or `Disabled` status, `Edit`, and `Delete` with confirmation modal).
  - [x] Render Bookings on My Courts table with date filter picker (`Date` object) + `Show All` reset and player contact info.
- **Sub-phase 18.2 — Add / Edit Court Form (`views/court-form.html`, `courtForm.ctrl.js`)**
  - [x] Build shared form with 4 sections: Court Details, Venue & Location (with live image URL preview), Amenity Chips selector, and Pricing & Schedule (`timeOptions` dropdowns).
  - [x] Add live slot count preview & client-side `closeTime > openTime` validation before submit.
  - [x] Support pre-filling fields in Edit mode (`:id`) and guard pending owners cleanly back to `/owner`.
- **Phase 18 Checkpoint:** Owner Dashboard and Court Form views/controllers are implemented.

### Phase 19: Admin Console & 404 Page
- **Sub-phase 19.1 — Admin Dashboard (`views/admin-dashboard.html`, `admin.ctrl.js`)**
  - [x] Render 5 KPI cards from `/api/admin/stats` (highlighting pending owner approvals if `> 0`).
  - [x] Build `User Management` tab: Role & Status filter dropdowns, `Approve` button on pending owners, `Block`/`Unblock` toggle with confirmation modal.
  - [x] Build `Court Moderation` tab: All courts list with owner name/email and `Enable`/`Disable` toggle (`PATCH /toggle`).
- **Sub-phase 19.2 — 404 Page (`views/404.html`)**
  - [x] Render clean unknown-route screen with navigation back to `/` and `/courts`.
- **Phase 19 Checkpoint:** All 11 views + 404 and 10 controllers exist and pass syntax/asset checks.

---

## PART E — INTEGRATION QA, DOCUMENTATION, DEMO & VIVA (PHASES 20–24)

### Phase 20: End-to-End Concurrency & Security Testing
- **Sub-phase 20.1 — Double-Booking & Rebook Verification (Live MongoDB Required)**
  - [x] Verified concurrent simultaneous `POST /api/bookings` race (`Promise.all`) returns one `201` and one `409`, plus cancel-then-rebook `200` → `201`, via `npm run test:integration`.
  - [x] Verified simultaneous 2-browser booking conflict (`409` toast + automatic slot-grid refresh turning the slot disabled) and UI cancel-then-rebook via Playwright Chrome E2E.
- **Sub-phase 20.2 — Security & Access Boundary Audit (Live MongoDB Required)**
  - [x] Verified browser route guards (`/#!/admin` redirecting logged-in player to `/#!/player`) and `cmFallback` SVG replacement in Chrome E2E.
  - [x] Verified blocked user live `403` revocation (both API integration and browser auto-logout to `/#!/login`), blocked login `403` alert, and non-admin escalation rejection.
- **Phase 20 Checkpoint:** Unit/HTTP (`11/11`), 23-endpoint API integration (`4/4`), and full 2-browser E2E concurrency/security flows all passed.

### Phase 21: Responsive Layout, UX Polish & Browser Console Audit
- **Sub-phase 21.1 — Responsive Breakpoint Testing**
  - [x] Visually verified public views (`home`, `courts`, `court-detail`, `login`, `register`, `404`) via headless Chrome screenshots at `1280px`, `768px`, and `375px`, and verified rendered AngularJS DOM without unrendered `{{}}` tags.
  - [x] Verified authenticated dashboard views (`player`, `owner`, `court-form`, `admin`, `profile`) at `1280px`, `768px`, and `375px` (`scrollWidth <= innerWidth`, mobile navbar toggle working) in Chrome E2E.
- **Sub-phase 21.2 — Final UI & Error Sweep**
  - [x] Verified spinners, skeletons, toast notifications, confirmation modals, image `onerror` fallback, fixed `$rootScope:infdig` via cached user reference, and confirmed zero unexpected browser console or page errors.
- **Phase 21 Checkpoint:** All views, modals, toasts, responsive breakpoints, and browser console checks passed cleanly.

### Phase 22: Diagrams, Screenshots & `README.md`
- **Sub-phase 22.1 — Architecture & Visual Artifacts**
  - [x] Export clean ER diagram (`docs/er-diagram.png`) covering the 3 collections and partial index.
  - [x] Export System Architecture diagram (`docs/architecture.png`) showing AngularJS ↔ Express ↔ JWT/RBAC ↔ MongoDB.
  - [x] Capture polished public & responsive screenshots into `docs/screenshots/` (`home-desktop`, `courts-desktop`, `courts-tablet-768`, `courts-mobile-375`, `court-detail`, `login`, `register`, `page-404`).
  - [x] Capture authenticated dashboard screenshots (`player-dashboard`, `owner-dashboard`, `court-form`, `admin-dashboard`, `profile`) into `docs/screenshots/` and visually inspect them.
- **Sub-phase 22.2 — Comprehensive `README.md`**
  - [x] Write root `README.md` covering problem statement, Lite feature list, tech stack, setup & seed instructions, `.env.example` reference, 23-endpoint API table, test instructions, and double-booking highlight.
- **Phase 22 Checkpoint:** `README.md`, ER/Architecture diagrams, and all 13 UI screenshots are complete.

### Phase 23: Demo Dataset Reset & Live Rehearsal
- **Sub-phase 23.1 — Fresh Re-Seed & 5-Minute Script Rehearsal (Run Twice)**
  - [ ] Re-run `npm run seed` before rehearsal to ensure clean, deterministic demo records.
  - [ ] Rehearse the full 11-step demo sequence twice end-to-end:
    1. Admin logs in → displays 5 stat cards.
    2. Second window registers new Owner → lands on "Awaiting approval" banner.
    3. Admin approves new Owner in Users table.
    4. Owner refreshes `/owner` → banner clears → adds a new Court.
    5. Player logs in, searches by sport/city, opens the court.
    6. Player picks a date and books `18:00` → success toast + `/player`.
    7. Second player opens same court/date (`18:00` greyed out) + Postman sends duplicate booking → demonstrates `409`.
    8. First player cancels booking → `18:00` slot becomes available again.
    9. Owner dashboard shows booking and cancellation records.
    10. Admin blocks a user → blocked user login fails (`403`).
    11. Conclude with Postman collection (16 tests passing) and project folder walkthrough.
- **Phase 23 Checkpoint:** Live rehearsal pending Atlas `MONGO_URI`.

### Phase 24: Viva Defense Readiness & Final Definition of Done
- **Sub-phase 24.1 — Professor Viva Preparation**
  - [x] Prepared code-accurate viva Q&A and 11-step demo reference in [Viva_and_Demo_Guide_Lite.md](./Viva_and_Demo_Guide_Lite.md) covering: 3 collections vs 4 (embedded venue + booking snapshots), MongoDB/Express vs Firebase, atomic unique partial index (`11000` → `409`), live-status JWT check in `protect`, and string `YYYY-MM-DD`/`HH:mm` + `TZ=Asia/Kolkata`.
- **Sub-phase 24.2 — Final Hygiene & Git Sign-Off**
  - [x] Verify `.env` is NOT committed, all secrets use `.env.example`, and Postman collection is exported in `postman/`.
  - [x] Create clean Git commit history with `.env` untracked; confirm remaining live Atlas `MONGO_URI` (Phase 2.1) & Atlas demo run (Phase 23.1) once credentials are added.
- **Phase 24 Checkpoint:** Viva guide, codebase, Postman suite, E2E checks, diagrams, and 13 screenshots are complete; only Atlas `MONGO_URI` provisioning and live Atlas rehearsal remain.
