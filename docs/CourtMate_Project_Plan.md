# CourtMate: Complete Project Plan

> A sports court booking platform where **players** search and book slots, **court owners** list and manage venues, and an **admin** approves owners and keeps the platform clean.

**Stack:** HTML5 · CSS3 · Bootstrap 5 · AngularJS · JavaScript · Node.js · Express.js · **MongoDB (Mongoose)** · JWT · Postman

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Scope: Core vs Enhancements](#2-scope-core-vs-enhancements)
3. [Tech Stack and Why](#3-tech-stack-and-why)
4. [System Architecture](#4-system-architecture)
5. [Roles and Permissions](#5-roles-and-permissions)
6. [Database Design](#6-database-design)
7. [Business Rules](#7-business-rules)
8. [REST API Specification](#8-rest-api-specification)
9. [Backend Implementation Guide](#9-backend-implementation-guide)
10. [Frontend Implementation Guide](#10-frontend-implementation-guide)
11. [UI/UX Plan](#11-uiux-plan)
12. [Security Checklist](#12-security-checklist)
13. [Folder Structure](#13-folder-structure)
14. [Environment and Setup](#14-environment-and-setup)
15. [Testing Plan (Postman and Manual)](#15-testing-plan-postman-and-manual)
16. [Build Timeline](#16-build-timeline)
17. [Demo Script](#17-demo-script)
18. [Viva Preparation](#18-viva-preparation)
19. [Deployment (Optional)](#19-deployment-optional)
20. [Future Scope](#20-future-scope)
21. [Definition of Done](#21-definition-of-done)

---

## 1. Project Overview

**Problem:** Finding and booking a sports court (badminton, tennis, football turf, etc.) usually means phone calls and WhatsApp messages. Owners struggle with double bookings and manual records.

**Solution:** CourtMate gives all three parties one place to work.

| User | What they get |
|---|---|
| Player | Search courts by sport, city and price; see live slot availability; book and cancel online |
| Court Owner | List facilities and courts, set hours and prices, see who has booked |
| Admin | Approve owners, block bad users, disable courts, view platform stats |

**Goal for submission:** a complete, working, end-to-end project with a clean UI that can be explained confidently to professors.

---

## 2. Scope: Core vs Enhancements

### 2.1 Core (from the original requirements)

| Module | Features |
|---|---|
| Authentication | Register, login, logout |
| Homepage | Navigation, introduction, available courts |
| Player | Search courts, view details, book courts |
| Court Owner | Add, view, edit, delete courts |
| Admin | View users, approve owners, manage courts |
| Booking | Book, view and cancel bookings |
| Profile | View and update personal information |

### 2.2 Enhancements (ranked by value)

| Rank | Enhancement | Why it matters |
|---|---|---|
| 1 | **Double-booking prevention** (unique partial index plus friendly 409 error) | Strongest technical talking point |
| 2 | **Real slot availability** (court hours and slot length produce a slot grid per date) | Makes booking feel real |
| 3 | **JWT authentication, bcrypt hashing, role middleware** | Replaces Firebase Auth; easy to explain |
| 4 | **Owner approval flow** (owner starts as `pending`) | Gives the admin role a real purpose |
| 5 | **Owner booking view and admin stats** | Makes dashboards meaningful |

**Optional (only if time remains):** ratings and reviews after completed bookings, image upload via Multer, a "Pay at venue" label on bookings.

**Deliberately excluded:** online payments, chat, notifications, maps. They add risk without helping the viva.

---

## 3. Tech Stack and Why

| Layer | Technology | Reason |
|---|---|---|
| Structure | HTML5 | Required |
| Styling | CSS3 + Bootstrap 5 | Required; fast responsive UI |
| Frontend logic | AngularJS 1.8.x (`ngRoute`, `$http`, services, interceptors) | Required |
| App logic | JavaScript (ES6+) | Required |
| Backend | Node.js + Express.js | Required; REST APIs |
| Database | **MongoDB Atlas + Mongoose** | Replaces Firebase Realtime Database |
| Auth | **JWT + bcryptjs** | Replaces Firebase Authentication |
| Validation | `express-validator` | Clean input checks |
| API testing | Postman | Required |
| Misc | `dotenv`, `cors`, `helmet`, `morgan`, `nodemon` | Config, security, logging, dev reload |

> **Note:** AngularJS 1.x is end-of-life, but it is a stated requirement and works fine for this project. If asked, say it was chosen to meet the syllabus requirement and that the architecture (services, REST, token auth) transfers directly to modern Angular.

---

## 4. System Architecture

```mermaid
flowchart LR
    A[Browser<br/>AngularJS + Bootstrap] -- HTTPS / JSON --> B[Express.js REST API]
    B --> C[Auth Middleware<br/>JWT + Role Check]
    C --> D[Controllers]
    D --> E[(MongoDB Atlas)]
    B -. serves static files .-> A
```

**Request flow (booking example):**

1. The player clicks **Book** on a slot.
2. The AngularJS service sends `POST /api/bookings` with the JWT in the `Authorization` header.
3. Express runs `protect` (verify token), then `authorize('player')`.
4. The controller validates the input, checks the slot, and creates the booking.
5. MongoDB's unique partial index is the final guard against a race condition.
6. The API returns `201`, or `409` if the slot was just taken.
7. The UI shows a success toast and refreshes the slot grid.

**Deployment shape:** Express serves the `client/` folder as static files, so there is one server and no CORS headaches.

---

## 5. Roles and Permissions

| Action | Player | Owner | Admin |
|---|:--:|:--:|:--:|
| Register / login / logout | ✅ | ✅ | ✅ (login only) |
| Browse and search courts | ✅ | ✅ | ✅ |
| View court details and slots | ✅ | ✅ | ✅ |
| Book a court | ✅ | ❌ | ❌ |
| View and cancel own bookings | ✅ | ❌ | ❌ |
| Add / edit / delete own facilities and courts | ❌ | ✅ (approved only) | ❌ |
| View bookings on own courts | ❌ | ✅ | ✅ (all) |
| View all users | ❌ | ❌ | ✅ |
| Approve or block users | ❌ | ❌ | ✅ |
| Enable, disable or delete any court | ❌ | ❌ | ✅ |
| View and update own profile | ✅ | ✅ | ✅ |

**Account states (`users.status`):**

| Status | Meaning | Behaviour |
|---|---|---|
| `active` | Normal | Full access for the role |
| `pending` | Owner awaiting approval | Can log in; dashboard shows "Awaiting admin approval"; cannot create courts (403) |
| `blocked` | Banned by admin | Cannot log in (403) |

Players register as `active`. Owners register as `pending`. The admin is created by a seed script (admins cannot self-register).

---

## 6. Database Design

Four collections only, as required: `users`, `facilities`, `courts`, `bookings`.

### 6.1 ER Diagram

```mermaid
erDiagram
    USERS ||--o{ FACILITIES : owns
    FACILITIES ||--o{ COURTS : contains
    USERS ||--o{ BOOKINGS : makes
    COURTS ||--o{ BOOKINGS : receives

    USERS {
        ObjectId _id
        string name
        string email
        string passwordHash
        string phone
        string role
        string status
        date createdAt
    }
    FACILITIES {
        ObjectId _id
        ObjectId owner
        string name
        string address
        string city
        string description
        array amenities
        string image
    }
    COURTS {
        ObjectId _id
        ObjectId facility
        ObjectId owner
        string name
        string sport
        string surface
        number pricePerHour
        string openTime
        string closeTime
        number slotDuration
        boolean isActive
    }
    BOOKINGS {
        ObjectId _id
        ObjectId player
        ObjectId court
        ObjectId facility
        string date
        string startTime
        string endTime
        number price
        string status
    }
```

### 6.2 Why facilities and courts are separate

A **facility** is the venue (one address, many amenities). A **court** is a bookable unit inside it (Court 1 badminton, Court 2 badminton, Turf A). Separating them avoids repeating address data and lets one owner run many courts.

### 6.3 Mongoose Schemas

**`models/User.js`**

```js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name:  { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  phone: { type: String, trim: true },
  role:  { type: String, enum: ['player', 'owner', 'admin'], default: 'player' },
  status:{ type: String, enum: ['active', 'pending', 'blocked'], default: 'active' }
}, { timestamps: true });

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

module.exports = mongoose.model('User', userSchema);
```

**`models/Facility.js`**

```js
const mongoose = require('mongoose');

const facilitySchema = new mongoose.Schema({
  owner:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name:        { type: String, required: true, trim: true },
  address:     { type: String, required: true },
  city:        { type: String, required: true, trim: true },
  description: String,
  amenities:   [String],          // e.g. ['Parking', 'Showers', 'Floodlights']
  image:       String             // URL or uploaded path
}, { timestamps: true });

module.exports = mongoose.model('Facility', facilitySchema);
```

**`models/Court.js`**

```js
const mongoose = require('mongoose');

const courtSchema = new mongoose.Schema({
  facility:     { type: mongoose.Schema.Types.ObjectId, ref: 'Facility', required: true },
  owner:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name:         { type: String, required: true, trim: true },
  sport:        { type: String, required: true,
                  enum: ['Badminton', 'Tennis', 'Football', 'Cricket', 'Basketball', 'Table Tennis', 'Squash', 'Other'] },
  surface:      String,
  pricePerHour: { type: Number, required: true, min: 0 },
  openTime:     { type: String, default: '06:00' },   // "HH:mm"
  closeTime:    { type: String, default: '22:00' },
  slotDuration: { type: Number, default: 60, enum: [30, 60, 90, 120] }, // minutes
  isActive:     { type: Boolean, default: true }
}, { timestamps: true });

courtSchema.index({ sport: 1, isActive: 1 });

module.exports = mongoose.model('Court', courtSchema);
```

**`models/Booking.js`**

```js
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  player:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  court:     { type: mongoose.Schema.Types.ObjectId, ref: 'Court', required: true },
  facility:  { type: mongoose.Schema.Types.ObjectId, ref: 'Facility', required: true },
  date:      { type: String, required: true },       // "YYYY-MM-DD"
  startTime: { type: String, required: true },       // "HH:mm"
  endTime:   { type: String, required: true },
  price:     { type: Number, required: true },
  status:    { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' }
}, { timestamps: true });

// Only ONE confirmed booking per court + date + start time.
// Cancelled bookings are ignored, so the slot becomes bookable again.
bookingSchema.index(
  { court: 1, date: 1, startTime: 1 },
  { unique: true, partialFilterExpression: { status: 'confirmed' } }
);

module.exports = mongoose.model('Booking', bookingSchema);
```

> Dates and times are stored as plain strings (`YYYY-MM-DD`, `HH:mm`). This is deliberate: it avoids time-zone bugs and keeps the logic beginner-friendly.

---

## 7. Business Rules

| # | Rule | Enforced where |
|---|---|---|
| 1 | Email must be unique; password at least 6 characters | Schema + validator |
| 2 | Owners register as `pending`; only `active` owners can create courts | Controller / middleware |
| 3 | Blocked users cannot log in | Login controller |
| 4 | A court's `closeTime` must be after `openTime`, and the window must divide evenly into slots | Validator |
| 5 | Bookings cannot be made for past dates or past times today | Booking controller |
| 6 | A slot must exist in the court's generated slot list | Booking controller |
| 7 | Inactive courts cannot be booked | Booking controller |
| 8 | **Only one confirmed booking per court, date and start time** | Unique partial index (plus pre-check) |
| 9 | Players cancel only their own bookings, only before the start time | Booking controller |
| 10 | Owners edit or delete only their own facilities and courts | Ownership check |
| 11 | A court with future confirmed bookings cannot be deleted (disable it instead) | Court controller |
| 12 | Price = `pricePerHour × slotDuration / 60`, stored on the booking at booking time | Booking controller |
| 13 | A player cannot book overlapping slots on different courts at the same time | Optional (nice to have) |

---

## 8. REST API Specification

**Base URL:** `/api`  
**Auth header:** `Authorization: Bearer <token>`  
**Response shape:**

```json
{ "success": true, "data": { } }
{ "success": false, "message": "Slot already booked" }
```

### 8.1 Auth

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register as `player` or `owner` |
| POST | `/auth/login` | Public | Returns JWT and user object |
| GET | `/auth/me` | Any logged-in | Current user |

*Logout is client-side: remove the token from `localStorage` and redirect to login.*

**Register body**

```json
{ "name": "Rahul Mehta", "email": "rahul@mail.com", "password": "secret123", "phone": "9876543210", "role": "player" }
```

**Login response**

```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOi...",
    "user": { "_id": "...", "name": "Rahul Mehta", "role": "player", "status": "active" }
  }
}
```

### 8.2 Profile

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/profile` | Any logged-in | View profile |
| PUT | `/profile` | Any logged-in | Update name and phone |
| PUT | `/profile/password` | Any logged-in | Change password (needs current password) |

### 8.3 Public court browsing

| Method | Endpoint | Description |
|---|---|---|
| GET | `/courts` | List active courts. Query: `q`, `sport`, `city`, `minPrice`, `maxPrice`, `page`, `limit` |
| GET | `/courts/:id` | Court details with facility info |
| GET | `/courts/:id/slots?date=YYYY-MM-DD` | Slot grid with availability |
| GET | `/meta/filters` | Distinct sports and cities for dropdowns |

**Slots response**

```json
{
  "success": true,
  "data": {
    "date": "2026-12-10",
    "slots": [
      { "startTime": "06:00", "endTime": "07:00", "available": true },
      { "startTime": "07:00", "endTime": "08:00", "available": false }
    ]
  }
}
```

### 8.4 Owner

| Method | Endpoint | Description |
|---|---|---|
| POST | `/owner/facilities` | Create facility |
| GET | `/owner/facilities` | List own facilities |
| PUT | `/owner/facilities/:id` | Update facility |
| DELETE | `/owner/facilities/:id` | Delete (blocked if it has courts) |
| POST | `/owner/courts` | Create court |
| GET | `/owner/courts` | List own courts |
| PUT | `/owner/courts/:id` | Update court |
| DELETE | `/owner/courts/:id` | Delete court (rule 11) |
| GET | `/owner/bookings` | Bookings on own courts. Query: `date`, `status` |
| GET | `/owner/stats` | Courts count, bookings count, revenue |

### 8.5 Player bookings

| Method | Endpoint | Description |
|---|---|---|
| POST | `/bookings` | Create booking |
| GET | `/bookings/my` | Own bookings (upcoming and past) |
| PATCH | `/bookings/:id/cancel` | Cancel own booking |

**Create booking body**

```json
{ "courtId": "665f...", "date": "2026-12-10", "startTime": "18:00" }
```

### 8.6 Admin

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/users?role=&status=` | List users |
| PATCH | `/admin/users/:id/approve` | Set owner to `active` |
| PATCH | `/admin/users/:id/block` | Toggle block / unblock |
| GET | `/admin/courts` | All courts with owner info |
| PATCH | `/admin/courts/:id/toggle` | Enable or disable a court |
| DELETE | `/admin/courts/:id` | Remove a court |
| GET | `/admin/bookings` | All bookings |
| GET | `/admin/stats` | Totals for users, owners, pending owners, courts, bookings |

### 8.7 Status codes used

`200` OK · `201` Created · `400` Validation error · `401` Not logged in · `403` Wrong role or blocked · `404` Not found · `409` Slot already booked / duplicate email · `500` Server error

---

## 9. Backend Implementation Guide

### 9.1 `server/app.js`

```js
require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./config/db');

const app = express();
connectDB();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/auth',    require('./routes/authRoutes'));
app.use('/api/profile', require('./routes/profileRoutes'));
app.use('/api/courts',  require('./routes/courtRoutes'));
app.use('/api/meta',    require('./routes/metaRoutes'));
app.use('/api/owner',   require('./routes/ownerRoutes'));
app.use('/api/bookings',require('./routes/bookingRoutes'));
app.use('/api/admin',   require('./routes/adminRoutes'));

// Serve the AngularJS frontend
app.use(express.static(path.join(__dirname, '..', 'client')));

app.use(require('./middleware/errorHandler'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`CourtMate running on port ${PORT}`));
```

### 9.2 Auth middleware: `middleware/auth.js`

```js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.split(' ')[1] : null;
    if (!token) return res.status(401).json({ success: false, message: 'Please log in' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ success: false, message: 'User no longer exists' });
    if (user.status === 'blocked')
      return res.status(403).json({ success: false, message: 'Account blocked' });

    req.user = user;
    next();
  } catch (err) {
    res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

exports.authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role))
    return res.status(403).json({ success: false, message: 'Access denied' });
  next();
};

// Owners must be approved before creating courts
exports.approvedOwner = (req, res, next) => {
  if (req.user.status !== 'active')
    return res.status(403).json({ success: false, message: 'Your account is awaiting admin approval' });
  next();
};
```

### 9.3 Register and login: `controllers/authController.js` (core logic)

```js
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone, role } = req.body;
    const safeRole = role === 'owner' ? 'owner' : 'player';   // never allow 'admin' here

    if (await User.findOne({ email }))
      return res.status(409).json({ success: false, message: 'Email already registered' });

    const user = await User.create({
      name, email, phone,
      passwordHash: await bcrypt.hash(password, 10),
      role: safeRole,
      status: safeRole === 'owner' ? 'pending' : 'active'
    });

    res.status(201).json({ success: true, data: { token: sign(user._id), user: clean(user) } });
  } catch (e) { next(e); }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    if (user.status === 'blocked')
      return res.status(403).json({ success: false, message: 'Account blocked. Contact admin.' });

    res.json({ success: true, data: { token: sign(user._id), user: clean(user) } });
  } catch (e) { next(e); }
};

const clean = (u) => ({ _id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role, status: u.status });
```

### 9.4 Slot generation: `utils/slots.js`

```js
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const toStr = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

exports.generateSlots = (openTime, closeTime, duration) => {
  const slots = [];
  for (let s = toMin(openTime); s + duration <= toMin(closeTime); s += duration) {
    slots.push({ startTime: toStr(s), endTime: toStr(s + duration) });
  }
  return slots;
};

exports.isPast = (date, time) => new Date(`${date}T${time}:00`) <= new Date();
```

### 9.5 Slot availability: `GET /courts/:id/slots`

```js
exports.getSlots = async (req, res, next) => {
  try {
    const court = await Court.findById(req.params.id);
    if (!court || !court.isActive) return res.status(404).json({ success: false, message: 'Court not found' });

    const { date } = req.query;
    const taken = await Booking.find({ court: court._id, date, status: 'confirmed' }).select('startTime');
    const takenSet = new Set(taken.map(b => b.startTime));

    const slots = generateSlots(court.openTime, court.closeTime, court.slotDuration).map(s => ({
      ...s,
      available: !takenSet.has(s.startTime) && !isPast(date, s.startTime)
    }));

    res.json({ success: true, data: { date, slots } });
  } catch (e) { next(e); }
};
```

### 9.6 Create booking (the most important function)

```js
exports.createBooking = async (req, res, next) => {
  try {
    const { courtId, date, startTime } = req.body;

    const court = await Court.findById(courtId);
    if (!court || !court.isActive)
      return res.status(404).json({ success: false, message: 'Court not available' });

    if (isPast(date, startTime))
      return res.status(400).json({ success: false, message: 'Cannot book a past slot' });

    const slot = generateSlots(court.openTime, court.closeTime, court.slotDuration)
      .find(s => s.startTime === startTime);
    if (!slot)
      return res.status(400).json({ success: false, message: 'Invalid time slot' });

    const booking = await Booking.create({
      player: req.user._id,
      court: court._id,
      facility: court.facility,
      date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      price: (court.pricePerHour * court.slotDuration) / 60
    });

    res.status(201).json({ success: true, data: booking });
  } catch (err) {
    // The unique partial index fires if two players hit the same slot at once
    if (err.code === 11000)
      return res.status(409).json({ success: false, message: 'Sorry, this slot was just booked. Please pick another.' });
    next(err);
  }
};
```

### 9.7 Cancel booking

```js
exports.cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, player: req.user._id });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (booking.status === 'cancelled')
      return res.status(400).json({ success: false, message: 'Already cancelled' });
    if (isPast(booking.date, booking.startTime))
      return res.status(400).json({ success: false, message: 'Cannot cancel a past booking' });

    booking.status = 'cancelled';
    await booking.save();
    res.json({ success: true, data: booking });
  } catch (e) { next(e); }
};
```

### 9.8 Court search with filters

```js
exports.listCourts = async (req, res, next) => {
  try {
    const { q, sport, city, minPrice, maxPrice, page = 1, limit = 9 } = req.query;
    const filter = { isActive: true };
    if (sport) filter.sport = sport;
    if (minPrice || maxPrice) filter.pricePerHour = {
      ...(minPrice && { $gte: +minPrice }), ...(maxPrice && { $lte: +maxPrice })
    };

    // city and text search live on the facility, so find matching facilities first
    const fFilter = {};
    if (city) fFilter.city = new RegExp(`^${city}$`, 'i');
    if (q) fFilter.$or = [{ name: new RegExp(q, 'i') }, { address: new RegExp(q, 'i') }];
    if (city || q) {
      const ids = await Facility.find(fFilter).distinct('_id');
      filter.facility = { $in: ids };
    }

    const total = await Court.countDocuments(filter);
    const courts = await Court.find(filter)
      .populate('facility', 'name address city image amenities')
      .skip((page - 1) * limit).limit(+limit).sort({ createdAt: -1 });

    res.json({ success: true, data: { courts, total, page: +page, pages: Math.ceil(total / limit) } });
  } catch (e) { next(e); }
};
```

> Escape regex special characters in `q` and `city` (a small `escapeRegex` helper) to avoid regex injection.

### 9.9 Admin approve and block

```js
exports.approveOwner = async (req, res, next) => {
  try {
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'owner' }, { status: 'active' }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: 'Owner not found' });
    res.json({ success: true, data: user });
  } catch (e) { next(e); }
};

exports.toggleBlock = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role === 'admin')
      return res.status(404).json({ success: false, message: 'User not found' });
    user.status = user.status === 'blocked' ? 'active' : 'blocked';
    await user.save();
    res.json({ success: true, data: user });
  } catch (e) { next(e); }
};
```

### 9.10 Global error handler: `middleware/errorHandler.js`

```js
module.exports = (err, req, res, next) => {
  console.error(err);
  if (err.name === 'ValidationError')
    return res.status(400).json({ success: false, message: Object.values(err.errors).map(e => e.message).join(', ') });
  if (err.name === 'CastError')
    return res.status(400).json({ success: false, message: 'Invalid ID' });
  res.status(500).json({ success: false, message: 'Something went wrong' });
};
```

### 9.11 Seed script: `seed/seed.js`

Creates:

- 1 admin: `admin@courtmate.com` (change the password before demo)
- 2 approved owners and 1 pending owner
- 3 players
- 4 facilities across 2 to 3 cities
- 8 to 10 courts across different sports
- A handful of bookings (past and future)

Run with `npm run seed`. This guarantees a good-looking demo every time.

---

## 10. Frontend Implementation Guide

### 10.1 Setup

Load via CDN in `index.html`:

```html
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
<link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.css" rel="stylesheet">
<script src="https://ajax.googleapis.com/ajax/libs/angularjs/1.8.3/angular.min.js"></script>
<script src="https://ajax.googleapis.com/ajax/libs/angularjs/1.8.3/angular-route.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
```

### 10.2 App module, routes and guards: `js/app.js`

```js
angular.module('courtmate', ['ngRoute'])

.config(function ($routeProvider, $httpProvider) {
  $routeProvider
    .when('/',                 { templateUrl: 'views/home.html',        controller: 'HomeCtrl' })
    .when('/login',            { templateUrl: 'views/login.html',       controller: 'AuthCtrl' })
    .when('/register',         { templateUrl: 'views/register.html',    controller: 'AuthCtrl' })
    .when('/courts',           { templateUrl: 'views/courts.html',      controller: 'CourtsCtrl' })
    .when('/courts/:id',       { templateUrl: 'views/court-detail.html',controller: 'CourtDetailCtrl' })
    .when('/player/dashboard', { templateUrl: 'views/player-dashboard.html', controller: 'PlayerCtrl', roles: ['player'] })
    .when('/owner/dashboard',  { templateUrl: 'views/owner-dashboard.html',  controller: 'OwnerCtrl',  roles: ['owner'] })
    .when('/owner/courts/new', { templateUrl: 'views/court-form.html',  controller: 'CourtFormCtrl', roles: ['owner'] })
    .when('/owner/courts/:id/edit', { templateUrl: 'views/court-form.html', controller: 'CourtFormCtrl', roles: ['owner'] })
    .when('/admin/dashboard',  { templateUrl: 'views/admin-dashboard.html',  controller: 'AdminCtrl',  roles: ['admin'] })
    .when('/profile',          { templateUrl: 'views/profile.html',     controller: 'ProfileCtrl', roles: ['player', 'owner', 'admin'] })
    .otherwise({ templateUrl: 'views/404.html' });

  $httpProvider.interceptors.push('authInterceptor');
})

// Attach token; auto-logout on 401
.factory('authInterceptor', function ($q, $window, $location) {
  return {
    request: function (config) {
      const token = $window.localStorage.getItem('cm_token');
      if (token) config.headers.Authorization = 'Bearer ' + token;
      return config;
    },
    responseError: function (rej) {
      if (rej.status === 401) {
        $window.localStorage.clear();
        $location.path('/login');
      }
      return $q.reject(rej);
    }
  };
})

// Route guard by role
.run(function ($rootScope, $location, AuthService) {
  $rootScope.$on('$routeChangeStart', function (e, next) {
    if (next.$$route && next.$$route.roles) {
      const user = AuthService.getUser();
      if (!user) { e.preventDefault(); $location.path('/login'); }
      else if (!next.$$route.roles.includes(user.role)) { e.preventDefault(); $location.path('/'); }
    }
  });
});
```

### 10.3 Services (one per resource)

| Service | Responsibility |
|---|---|
| `AuthService` | `register`, `login`, `logout`, `getUser`, `isLoggedIn`, `hasRole` |
| `CourtService` | `list(params)`, `get(id)`, `getSlots(id, date)`, `getFilters()` |
| `BookingService` | `create`, `myBookings`, `cancel` |
| `OwnerService` | Facility CRUD, court CRUD, owner bookings, stats |
| `AdminService` | Users, approve, block, courts, toggle, stats |
| `ProfileService` | Get, update, change password |
| `ToastService` | `success(msg)`, `error(msg)`, shows Bootstrap toasts |

### 10.4 Controllers and what each screen does

| Controller | Screen behaviour |
|---|---|
| `HomeCtrl` | Loads 6 featured courts; hero search bar redirects to `/courts?q=` |
| `AuthCtrl` | Login and register forms with validation messages; redirects by role after login |
| `CourtsCtrl` | Search bar and button, dropdown filters (sport, city, price range), court cards, pagination |
| `CourtDetailCtrl` | Court info; date picker (min = today); slot grid (available = green, taken = grey); confirm modal; Book button |
| `PlayerCtrl` | Tabs for Upcoming and Past; cancel with a confirm dialog |
| `OwnerCtrl` | Stat cards; facility and court tables with edit and delete; bookings table with date filter; pending-approval banner |
| `CourtFormCtrl` | Add and edit form (shared). Includes facility selection or inline facility creation |
| `AdminCtrl` | Stat cards; users table with filters and approve and block buttons; courts table with toggle and delete; bookings table |
| `ProfileCtrl` | Edit name and phone; change password section |

### 10.5 Booking UI flow (court detail page)

1. The user picks a **date** (the date input has `min` set to today).
2. The page calls `getSlots(id, date)` and renders the slot buttons.
3. The user clicks an available slot, which becomes highlighted.
4. A summary appears: court, date, time, price.
5. The user clicks **Confirm Booking**.
   - Not logged in: redirect to `/login` and return afterwards.
   - Logged in as owner or admin: show "Only players can book".
6. Success shows a toast ("Booking confirmed!") and redirects to the Player dashboard.
7. A `409` shows an error toast and refreshes the slot grid.

---

## 11. UI/UX Plan

### 11.1 Required UI components checklist

- [ ] Navigation bar (changes by role; collapses on mobile)
- [ ] Login and registration forms
- [ ] Player dashboard
- [ ] Owner dashboard
- [ ] Admin dashboard
- [ ] Court cards
- [ ] Search bar and search button
- [ ] Dropdown filters
- [ ] Date picker
- [ ] Time slot selector
- [ ] Add and edit forms
- [ ] Confirmation messages (toasts and modals)
- [ ] Responsive design

### 11.2 Design system

| Token | Value |
|---|---|
| Primary | `#16A34A` (sports green) |
| Primary dark | `#15803D` |
| Accent | `#F59E0B` (amber, for highlights and badges) |
| Dark text | `#111827` |
| Muted text | `#6B7280` |
| Background | `#F8FAFC` |
| Card radius | `12px`, soft shadow |
| Font | Poppins or Inter (Google Fonts) |

Override Bootstrap's primary colour with CSS variables in `style.css`.

### 11.3 Page-by-page notes

| Page | Design notes |
|---|---|
| Home | Full-width hero with search bar, "How it works" in 3 steps, featured courts grid, call-to-action for owners |
| Courts | Filter bar on top (desktop) or collapsible (mobile); card shows image, name, sport badge, city, price per hour, "View and Book" button |
| Court detail | Image and info on the left; booking panel (date plus slot grid) on the right, sticky on desktop |
| Dashboards | Stat cards on top, then tables or cards below; coloured status badges (green confirmed, red cancelled, amber pending) |
| Forms | Inline validation, disabled submit while loading, spinner on buttons |

### 11.4 Polish that scores well

- Loading spinners and skeleton cards while data loads.
- Empty states ("No bookings yet. Find a court").
- Toast notifications for every action.
- Confirmation modals for destructive actions (cancel, delete, block).
- A friendly 404 page.
- Consistent icons (Bootstrap Icons).
- Dark navbar with the logo and the active-link highlight.
- Fully tested at 375px (mobile), 768px (tablet) and 1280px (desktop).

---

## 12. Security Checklist

- [ ] Passwords hashed with bcrypt (10 salt rounds), never stored or returned in plain text
- [ ] `passwordHash` has `select: false`
- [ ] JWT secret stored in `.env`, never committed
- [ ] Token expiry set (7 days)
- [ ] Role chosen at registration is whitelisted (`player` or `owner` only)
- [ ] Every protected route uses `protect` and `authorize`
- [ ] Ownership checked on every owner update and delete (`owner: req.user._id`)
- [ ] Input validated with `express-validator`
- [ ] Regex input escaped in search
- [ ] `helmet` enabled
- [ ] `.env` in `.gitignore`; `.env.example` committed
- [ ] Generic login error ("Invalid email or password") so accounts are not revealed
- [ ] Optional: `express-rate-limit` on `/auth/login`

---

## 13. Folder Structure

```
courtmate/
├── server/
│   ├── config/
│   │   └── db.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Facility.js
│   │   ├── Court.js
│   │   └── Booking.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── profileController.js
│   │   ├── courtController.js
│   │   ├── ownerController.js
│   │   ├── bookingController.js
│   │   └── adminController.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── profileRoutes.js
│   │   ├── courtRoutes.js
│   │   ├── metaRoutes.js
│   │   ├── ownerRoutes.js
│   │   ├── bookingRoutes.js
│   │   └── adminRoutes.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── validate.js
│   │   └── errorHandler.js
│   ├── utils/
│   │   └── slots.js
│   ├── seed/
│   │   └── seed.js
│   └── app.js
├── client/
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   ├── img/
│   ├── js/
│   │   ├── app.js
│   │   ├── services/
│   │   │   ├── auth.service.js
│   │   │   ├── court.service.js
│   │   │   ├── booking.service.js
│   │   │   ├── owner.service.js
│   │   │   ├── admin.service.js
│   │   │   ├── profile.service.js
│   │   │   └── toast.service.js
│   │   └── controllers/
│   │       ├── home.ctrl.js
│   │       ├── auth.ctrl.js
│   │       ├── courts.ctrl.js
│   │       ├── courtDetail.ctrl.js
│   │       ├── player.ctrl.js
│   │       ├── owner.ctrl.js
│   │       ├── courtForm.ctrl.js
│   │       ├── admin.ctrl.js
│   │       └── profile.ctrl.js
│   └── views/
│       ├── home.html
│       ├── login.html
│       ├── register.html
│       ├── courts.html
│       ├── court-detail.html
│       ├── player-dashboard.html
│       ├── owner-dashboard.html
│       ├── court-form.html
│       ├── admin-dashboard.html
│       ├── profile.html
│       └── 404.html
├── postman/
│   └── CourtMate.postman_collection.json
├── docs/
│   ├── er-diagram.png
│   ├── architecture.png
│   └── screenshots/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 14. Environment and Setup

**`.env.example`**

```
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/courtmate
JWT_SECRET=change_this_to_a_long_random_string
```

**Install**

```bash
mkdir courtmate && cd courtmate
npm init -y
npm i express mongoose dotenv cors helmet morgan bcryptjs jsonwebtoken express-validator
npm i -D nodemon
```

**`package.json` scripts**

```json
"scripts": {
  "start": "node server/app.js",
  "dev": "nodemon server/app.js",
  "seed": "node server/seed/seed.js"
}
```

**Run**

```bash
npm run seed    # once
npm run dev     # open http://localhost:5000
```

---

## 15. Testing Plan (Postman and Manual)

### 15.1 Postman collection structure

Create one collection with folders: **Auth**, **Profile**, **Courts (public)**, **Owner**, **Bookings**, **Admin**.

- Use collection variables: `{{baseUrl}}`, `{{playerToken}}`, `{{ownerToken}}`, `{{adminToken}}`.
- Add a test script on each login request to save the token:

```js
pm.collectionVariables.set('playerToken', pm.response.json().data.token);
```

- Add simple assertions on every request (status code, `success` is true).
- Export the collection into `postman/` and commit it.

### 15.2 Test cases

| # | Test | Expected |
|---|---|---|
| 1 | Register with a new email | 201, token returned |
| 2 | Register with a duplicate email | 409 |
| 3 | Register with `role: "admin"` | Becomes `player` |
| 4 | Login with the wrong password | 401 |
| 5 | Login as a blocked user | 403 |
| 6 | Pending owner creates a court | 403 |
| 7 | Admin approves the owner, then the owner creates a court | 201 |
| 8 | Player calls an owner endpoint | 403 |
| 9 | No token on a protected route | 401 |
| 10 | Get slots for a date | Correct slot list |
| 11 | Book an available slot | 201 |
| 12 | Book the same slot again (any player) | 409 |
| 13 | Book a past date | 400 |
| 14 | Cancel own booking | 200, slot is available again |
| 15 | Cancel another player's booking | 404 |
| 16 | Owner edits another owner's court | 404 or 403 |
| 17 | Delete a court with future bookings | 400 |
| 18 | Admin blocks a user, then that user logs in | 403 |
| 19 | Search with filters | Correct filtered list |
| 20 | Update profile and change password | 200, then login with the new password works |

### 15.3 Manual UI checklist

- [ ] Every route guard works (player opens `/admin/dashboard` and is redirected)
- [ ] Refreshing the page keeps the user logged in
- [ ] Logout clears state and returns to login
- [ ] Mobile layout works on all pages
- [ ] No console errors on any page
- [ ] Every form shows validation errors properly

---

## 16. Build Timeline

About 3 weeks. Compress or stretch as the deadline requires; the order stays the same.

| Phase | Days | Tasks | Done when |
|---|---|---|---|
| **1. Setup** | 1–2 | Repo, Atlas cluster, Express skeleton, 4 models, seed script, error handler | Server runs, seed fills the database |
| **2. Auth and roles** | 3–4 | Register, login, `/me`, JWT middleware, role middleware, owner pending state, profile APIs | Postman tests 1–9 and 20 pass |
| **3. Owner and admin APIs** | 5–7 | Facility CRUD, court CRUD, public court list, search and filters, approve, block, toggle, stats | Postman tests 6–8, 16–19 pass |
| **4. Booking engine** | 8–10 | Slot generation, availability API, create and cancel booking, unique index, owner bookings | Postman tests 10–15 pass |
| **5. Frontend foundation** | 11–12 | `index.html`, navbar, routes, guards, interceptor, services, toast, login and register pages | Login works end to end in the browser |
| **6. Frontend features** | 13–17 | Home, court listing with filters, court detail with slot booking, player dashboard, owner dashboard and court form, admin dashboard, profile | All three roles complete their flows |
| **7. Polish** | 18–19 | Responsive fixes, loading and empty states, validation messages, 404, bug fixing | Manual checklist all ticked |
| **8. Demo prep** | 20–21 | README, diagrams, screenshots, Postman export, demo data reset, practice run | Dry run succeeds twice |

**If you fall behind, cut in this order:** pagination, owner stats, change-password, facility delete. Never cut the booking engine or the role flows.

---

## 17. Demo Script

Practise this order; it shows every role and the strongest feature.

1. **Admin** logs in and shows the stats cards.
2. Open a new browser window and **register a new owner**. The dashboard shows "Awaiting approval".
3. **Admin** approves the new owner from the users table.
4. **Owner** adds a facility and a court (price, hours, slot length).
5. **Player** registers, searches by sport and city, and opens the court.
6. Player picks a date and books **6 PM**; a toast confirms.
7. A **second player** opens the same court and date: 6 PM is greyed out. Try the API call in Postman to show the `409`.
8. First player **cancels**; the slot becomes available again.
9. **Owner** dashboard shows the booking and the cancellation.
10. **Admin** blocks a user; that user cannot log in.
11. Finish with the **Postman collection** and a quick look at the code structure.

---

## 18. Viva Preparation

| Question | Short answer |
|---|---|
| Why MongoDB over SQL? | Flexible documents, quick to model, Mongoose gives schema validation, and the data here has few complex joins. |
| Why MongoDB instead of Firebase? | Full control of the backend and the schema, and a standard REST architecture with Express rather than depending on a managed BaaS. |
| How does authentication work? | Password is hashed with bcrypt; on login the server signs a JWT; the client stores it and sends it in the Authorization header; middleware verifies it on each request. |
| How is logout handled with JWT? | The token is stateless, so logout removes it on the client. Expiry limits its lifetime. |
| How are roles enforced? | `protect` identifies the user and `authorize('owner')` checks the role. The frontend guards only improve UX; the real security is on the server. |
| How do you stop double booking? | A unique partial index on court, date and start time for confirmed bookings. Even simultaneous requests cannot both succeed; the second gets a duplicate key error, which I return as `409`. |
| Why a partial index? | So cancelled bookings do not block the slot. |
| Why separate facilities and courts? | One venue has many courts; avoids repeated address data and models real life. |
| Why store date and time as strings? | Avoids time-zone conversion bugs; slots are local wall-clock times. |
| What is the role of the owner approval step? | It gives the admin real control and prevents fake venues. |
| How is the slot grid generated? | From the court's open time, close time and slot duration, then marked unavailable using existing confirmed bookings and past times. |
| What is `$httpProvider` interceptor for? | Attaches the token to every request and logs the user out on a `401`. |
| What would you improve? | Online payments, email notifications, reviews, maps, and migrating the frontend to modern Angular. |
| How did you test it? | A Postman collection with 20 test cases covering success and failure paths, plus a manual UI checklist. |

---

## 19. Deployment (Optional)

| Part | Service |
|---|---|
| Database | MongoDB Atlas (free tier) |
| App (Express serving the client) | Render or Railway |
| Config | Set `MONGO_URI` and `JWT_SECRET` as environment variables |

Steps: push to GitHub, create a Web Service from the repo, set the build command to `npm install` and the start command to `npm start`, add the env vars, and allow the host's IP (or `0.0.0.0/0` for the demo) in Atlas network access.

A live URL in the final submission makes a strong impression.

---

## 20. Future Scope

- Online payments (Razorpay) and refunds
- Email and SMS booking confirmations
- Ratings and reviews
- Map view with nearby courts
- Recurring and multi-slot bookings
- Owner-defined peak and off-peak pricing
- Waitlist for taken slots
- Migration of the frontend to modern Angular or React
- Mobile app

---

## 21. Definition of Done

- [ ] All three roles complete their full flows without errors
- [ ] Double booking is impossible (verified with two accounts)
- [ ] Every API endpoint is in the Postman collection and passes
- [ ] Passwords are hashed; routes are protected; inputs are validated
- [ ] UI is responsive on mobile, tablet and desktop, with no console errors
- [ ] Seed script gives a polished demo dataset
- [ ] README includes setup steps, `.env.example`, features, the API list and screenshots
- [ ] ER diagram and architecture diagram are ready
- [ ] The demo script has been rehearsed at least twice
- [ ] Code is pushed to GitHub with clear commit history
