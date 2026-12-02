# CourtMate (Lite) — Viva Defense & 5-Minute Live Demo Guide

> **Quick Reference for Submission & Professor Review**  
> Mapped directly to the implemented files, tested behaviors, and diagrams ([Architecture](architecture.png) · [ER Diagram](er-diagram.png)).

---

## 1. 60-Second Project Pitch

CourtMate is a full-stack sports court booking platform built with **Node.js, Express, MongoDB (Mongoose), AngularJS 1.8, and Bootstrap 5**. It connects **Players** (search courts, view real-time date slots, book & cancel), **Court Owners** (pending admin approval, manage courts, inspect bookings), and an **Admin** (approve owners, block users, disable/enable courts, view platform KPIs)—all backed by a database-level unique partial index that makes double booking impossible.

---

## 2. Seeded Demo Accounts (`npm run seed`)

| Role | Email | Password | Initial Status |
|---|---|---|---|
| **Admin** | `admin@courtmate.com` | `Password123` | `active` |
| **Approved Owner 1** | `owner@courtmate.com` | `Password123` | `active` |
| **Approved Owner 2** | `owner2@courtmate.com` | `Password123` | `active` |
| **Pending Owner** | `pending.owner@courtmate.com` | `Password123` | `pending` |
| **Players (×3)** | `player@courtmate.com`, `player2@courtmate.com`, `player3@courtmate.com` | `Password123` | `active` |

---

## 3. 5-Minute Live Demo Script (11 Steps)

Before starting, make sure `.env` has your live `MONGO_URI`, then run `npm run seed` and `npm run dev` (`http://localhost:5000`).

1. **Admin Overview**: Log in as `admin@courtmate.com` → show the 5 KPI stat cards on `#!/admin` (`GET /api/admin/stats`).
2. **Owner Registration (`pending`)**: In a second browser window, register a new Owner on `#!/register` → lands on `#!/owner` showing the amber *"Account Awaiting Admin Approval"* banner with `+ Add New Court` locked (`status: 'pending'`).
3. **Admin Approval**: Switch back to Admin window → click **Approve** on the pending owner in the Users table (`PATCH /api/admin/users/:id/approve`).
4. **Owner Refresh & Add Court**: Refresh the Owner window (`AuthService.refreshMe()` calls `GET /api/auth/me`) → pending banner clears → open **Add New Court**, note the live daily slot preview, and create a court (`POST /api/owner/courts`).
5. **Player Search & Discovery**: Log in as `player@courtmate.com` → search courts by sport, city, and price (`GET /api/courts`, `GET /api/courts/cities`) → open a court detail page.
6. **Player Books a Slot**: Pick tomorrow's date, select `18:00–19:00`, review the live price summary, and confirm (`POST /api/bookings` → `201`) → redirects to `#!/player`.
7. **Double-Booking Prevention (`409`)**: Open the same court and date as a second player (`player2@courtmate.com`) → `18:00–19:00` is locked/greyed out. Send the duplicate `POST /api/bookings` request in Postman (`postman/CourtMate.postman_collection.json`) to demonstrate HTTP `409 Conflict`.
8. **Cancel & Automatic Re-Release**: In Player 1's dashboard, click **Cancel** → confirm in the Bootstrap modal (`PATCH /api/bookings/:id/cancel`) → reload Player 2's court page to show `18:00–19:00` is green/available again.
9. **Owner Booking Feed**: Log in as the court's owner → show the booking & cancellation records in **Bookings on My Courts** (`GET /api/owner/bookings`) with date filtering.
10. **Admin Block & Live Revocation**: In Admin Console, click **Block** on a test user (`PATCH /api/admin/users/:id/block`) → show that logging in fails with `403`, and an already-logged-in user's next API call returns `403` and logs out cleanly.
11. **Code & Verification Close**: Show `server/models/Booking.js` (partial unique index), `postman/CourtMate.postman_collection.json`, and run `npm test` (`11/11` unit/HTTP checks).

---

## 4. Key Viva Questions & Code-Backed Answers

| Question | Exact Code-Backed Answer | Where Implemented |
|---|---|---|
| **How do you prevent double booking?** | A MongoDB **unique compound partial index** on `{ court: 1, date: 1, startTime: 1 }` with `partialFilterExpression: { status: 'confirmed' }`. Even concurrent requests cannot both insert; Mongo throws error `11000`, which `createBooking` catches and returns as `409 Conflict`. | `server/models/Booking.js`, `server/controllers/bookingController.js` |
| **Why a *partial* index instead of a normal unique index?** | Because cancelled bookings (`status: 'cancelled'`) are excluded from the index, allowing another player to rebook that exact slot without deleting historical booking records. | `server/models/Booking.js` |
| **Why 3 collections instead of 4?** | Venue attributes (`venueName`, `address`, `city`, `amenities`, `image`) are embedded on `Court` so search/listing needs zero multi-collection joins, while `Booking` stores immutable court snapshots (`courtName`, `venueName`, `city`, `sport`) so history remains readable if a court is edited or deleted. | `server/models/Court.js`, `server/models/Booking.js` |
| **Why Express + MongoDB instead of Firebase?** | Full server-side ownership over REST routes, Mongoose schema validation, bcrypt password hashing, RBAC middleware, and atomic database unique constraints. | `server/app.js`, `server/models/*` |
| **How do you revoke a blocked user's stateless JWT immediately?** | `protect` verifies the JWT signature and then queries `User.findById(id)` on every protected request. If `user.status === 'blocked'`, the server immediately rejects with `403` and the AngularJS `authInterceptor` logs the user out. | `server/middleware/auth.js`, `client/js/app.js` |
| **How is role escalation prevented during registration?** | `authController.register` whitelists `role` strictly to `'owner'` or `'player'`; passing `'admin'` creates a `'player'`. Admin exists only via `server/seed/seed.js`. | `server/controllers/authController.js`, `server/seed/seed.js` |
| **Why store dates/times as strings + `TZ=Asia/Kolkata`?** | Court slots represent local wall-clock times (`"2026-12-10"`, `"18:00"`). Strings avoid UTC midnight-shift bugs, and `TZ=Asia/Kolkata` keeps `isPast(date, time)` accurate on cloud servers. | `server/utils/slots.js`, `.env.example` |
| **How is the slot grid generated and validated?** | `generateSlots` steps from `openTime` to `closeTime` by `slotDuration` (`30/60/90/120` min). `validateHours` checks `closeTime > openTime` and slot fit on both create and edit (`updateCourt` checks merged hours). `createBooking` verifies `startTime` matches an exact generated slot. | `server/utils/slots.js`, `server/controllers/ownerController.js`, `server/controllers/courtController.js` |
| **Why is `/cities` placed before `/:id` in `courtRoutes.js`?** | Express matches routes top-to-bottom; otherwise `/api/courts/cities` would match `/:id` with `id = "cities"` and trigger a Mongoose `CastError`. | `server/routes/courtRoutes.js` |
| **How does AngularJS handle auth, guards, and broken images?** | `authInterceptor` attaches `Bearer <token>` on `/api/*` and handles `401`/`403` logout; `$routeChangeStart` enforces `roles` and `returnUrl`; `AuthService` caches `cachedUser` and syncs `/api/auth/me` on boot/owner load; `cmFallback` swaps broken court URLs to an inline SVG. | `client/js/app.js`, `client/js/services/auth.service.js`, `client/js/services/court.service.js` |
| **Why serve `client/` from Express on one port?** | Same-origin static serving eliminates cross-origin friction in deployment while keeping REST `/api/*` endpoints testable directly in Postman (with `/api` JSON `404` fallback). | `server/app.js` |
