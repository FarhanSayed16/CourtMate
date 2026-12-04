# CourtMate (Lite) — Sports Court Booking Platform

A full-stack sports court discovery and slot-booking web application connecting **Players**, **Court Owners**, and an **Admin** under a single Express REST server + AngularJS SPA.

---

## Features by Role

| Role | Capabilities |
|---|---|
| **Player** | Search courts by keyword, sport, city, and max price; view real-time slot availability per date; book slots with atomic double-booking protection; view & cancel upcoming bookings; update profile |
| **Court Owner** | Register as `pending` until admin approval; add, edit, and delete own court listings; inspect incoming player bookings filtered by date; update profile |
| **Admin** | View platform KPIs; approve pending owners; block/unblock users; enable or disable any court listing without losing booking history |

---

## Tech Stack

- **Frontend**: HTML5, CSS3, Bootstrap 5.3.3, Bootstrap Icons 1.11.3, AngularJS 1.8.3 (`ngRoute`)
- **Backend**: Node.js, Express.js REST API (serves `client/` static files on the same port)
- **Database**: MongoDB (Mongoose) with 3 collections (`users`, `courts`, `bookings`)
- **Security**: JWT (`7d` expiry), `bcryptjs` (10 salt rounds), `helmet`, `cors`, role & status middleware
- **Testing**: Node built-in test suite (`npm test`) + Postman collection (`postman/CourtMate.postman_collection.json`)

---

## Project Structure

```text
courtmate/
├── server/
│   ├── app.js                  # Express bootstrap, middleware pipeline, API mounts, static hosting
│   ├── config/db.js            # MongoDB connection
│   ├── models/                 # User.js · Court.js · Booking.js
│   ├── middleware/             # auth.js (protect, authorize, approvedOwner) · errorHandler.js
│   ├── utils/slots.js          # Slot generator, date/time validators, isPast, escapeRegex
│   ├── routes/                 # auth · profile · court · owner · booking · admin
│   ├── controllers/            # auth · profile · court · owner · booking · admin
│   ├── seed/seed.js            # Demo data seeder + index sync
│   └── tests/selfCheck.js      # Unit/middleware self-checks
├── client/
│   ├── index.html              # App shell, navbar, toast stack, confirm modal
│   ├── css/style.css           # Deep Aubergine, Deep Forest & Warm Cream design tokens + CSS3 animations
│   └── js/                     # app.js · 6 services · 10 controllers · 11 HTML views + 404
├── postman/
│   └── CourtMate.postman_collection.json
├── docs/                       # Architecture plans, diagrams, screenshots
├── .env.example
├── .gitignore
└── package.json
```

---

## Setup & Running Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your MongoDB URI and JWT secret:
```env
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/courtmate
JWT_SECRET=replace_with_a_long_random_string
TZ=Asia/Kolkata
```

### 3. Seed Demo Data
```bash
npm run seed
```

**Seeded Demo Credentials (All Passwords: `Password123`):**
- **Admin:** `admin@courtmate.com` / `Password123`
- **Approved Owners:** `owner@courtmate.com`, `owner2@courtmate.com` / `Password123`
- **Pending Owner:** `pending.owner@courtmate.com` / `Password123`
- **Players:** `player@courtmate.com`, `player2@courtmate.com`, `player3@courtmate.com` / `Password123`

### 4. Run the Application
```bash
npm run dev     # Development with nodemon
# or
npm start       # Production Node run
```
Open `http://localhost:5000` in your browser.

### 5. Run Self-Check Tests & Postman Suite
```bash
npm test                  # Unit, middleware, asset & Express HTTP layer checks
npm run test:integration  # Full 23-endpoint & concurrent 409 integration suite (requires MongoDB)
```
Import `postman/CourtMate.postman_collection.json` into Postman and run against `http://localhost:5000/api`.

---

## Architecture & ER Diagrams

- [System Architecture](docs/architecture.png)
- [Entity Relationship Diagram](docs/er-diagram.png)
- UI Screenshots in [`docs/screenshots/`](docs/screenshots/)

---

## API Endpoints (23 Total)

| Module | Method & Path | Access | Purpose |
|---|---|---|---|
| **Auth** | `POST /api/auth/register` | Public | Register `player` (`active`) or `owner` (`pending`) |
| | `POST /api/auth/login` | Public | Login & issue JWT |
| | `GET /api/auth/me` | Logged in | Fetch live current user |
| **Profile** | `GET /api/profile` | Logged in | View profile |
| | `PUT /api/profile` | Logged in | Update `name` and `phone` |
| **Courts** | `GET /api/courts` | Public | Search/filter active courts (`q`, `sport`, `city`, `maxPrice`) |
| | `GET /api/courts/cities` | Public | Sorted distinct cities |
| | `GET /api/courts/:id` | Public | Active court details |
| | `GET /api/courts/:id/slots?date=` | Public | Date-wise slot availability grid |
| **Owner** | `POST /api/owner/courts` | Approved Owner | Create court |
| | `GET /api/owner/courts` | Owner | List own courts |
| | `PUT /api/owner/courts/:id` | Approved Owner | Edit own court |
| | `DELETE /api/owner/courts/:id` | Owner | Delete own court |
| | `GET /api/owner/bookings?date=` | Owner | Bookings on own courts |
| **Bookings** | `POST /api/bookings` | Player | Book slot (`409` on concurrent/duplicate) |
| | `GET /api/bookings/my` | Player | Own booking history |
| | `PATCH /api/bookings/:id/cancel` | Player | Cancel upcoming booking |
| **Admin** | `GET /api/admin/users` | Admin | Filterable non-admin users |
| | `PATCH /api/admin/users/:id/approve` | Admin | Approve pending owner |
| | `PATCH /api/admin/users/:id/block` | Admin | Block or unblock user |
| | `GET /api/admin/courts` | Admin | All courts with owner info |
| | `PATCH /api/admin/courts/:id/toggle` | Admin | Enable or disable court |
| | `GET /api/admin/stats` | Admin | Platform summary totals |

---

## Double-Booking Prevention Highlight

`Booking` defines a MongoDB **unique compound partial index** on `{ court: 1, date: 1, startTime: 1 }` with `partialFilterExpression: { status: 'confirmed' }`. Simultaneous booking requests cannot both succeed; MongoDB rejects the second insert with duplicate key error `11000`, which the API converts into HTTP `409 Conflict`, while cancelled bookings automatically release the slot.
