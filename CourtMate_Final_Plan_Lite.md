# CourtMate: Final Project Plan (Lite Version)

> A sports court booking platform where **players** search and book time slots, **court owners** list and manage courts, and an **admin** approves owners and manages users and courts.

**Stack:** HTML5 · CSS3 · Bootstrap 5 · AngularJS · JavaScript · Node.js · Express.js · **MongoDB (Mongoose)** · JWT · Postman

**Size:** 3 collections · 23 API endpoints · 9 pages · about 8 working days

---

## Table of Contents

1. [Project Summary](#1-project-summary)
2. [Final Scope](#2-final-scope)
3. [Tech Stack](#3-tech-stack)
4. [Architecture](#4-architecture)
5. [Roles and Permissions](#5-roles-and-permissions)
6. [Database Design](#6-database-design)
7. [Business Rules](#7-business-rules)
8. [API Specification](#8-api-specification)
9. [Backend Code Guide](#9-backend-code-guide)
10. [Frontend Guide](#10-frontend-guide)
11. [UI Plan](#11-ui-plan)
12. [Folder Structure](#12-folder-structure)
13. [Setup](#13-setup)
14. [Testing](#14-testing)
15. [8-Day Build Plan](#15-8-day-build-plan)
16. [Demo Script](#16-demo-script)
17. [Viva Q&A](#17-viva-qa)
18. [Definition of Done](#18-definition-of-done)

---

## 1. Project Summary

**Problem:** Booking a sports court usually means phone calls and messages. Owners face double bookings and manual records.

**Solution:** One web app where:

| User | What they can do |
|---|---|
| Player | Search courts by sport, city and price; see which slots are free on a date; book and cancel |
| Court Owner | Add and manage their courts; see who booked them |
| Admin | Approve owners, block users, disable courts, see platform stats |

---

## 2. Final Scope

### 2.1 Required features (from the original brief)

| Module | Features |
|---|---|
| Authentication | Register, login, logout |
| Homepage | Navigation, introduction, available courts |
| Player | Search courts, view details, book courts |
| Court Owner | Add, view, edit, delete courts |
| Admin | View users, approve owners, manage courts |
| Booking | Book, view bookings, cancel bookings |
| Profile | View and update personal information |

### 2.2 Enhancements included (ranked)

| Rank | Enhancement | Effort |
|---|---|---|
| 1 | **Double-booking prevention** using a unique partial index in MongoDB | ~5 lines |
| 2 | **JWT authentication** with bcrypt and role middleware (replaces Firebase Auth) | Needed anyway |
| 3 | **Slot grid per date**, generated from court hours and slot length | ~20 lines |
| 4 | **Owner approval flow**: owners start as `pending` until the admin approves | 1 field and 1 button |

### 2.3 Deliberately left out (to keep it finishable)

Separate facilities collection (venue details live on the court), pagination, revenue stats, change-password, image upload, payments, reviews, notifications, deployment as a requirement.

---

## 3. Tech Stack

| Layer | Technology |
|---|---|
| Structure | HTML5 |
| Styling | CSS3 + Bootstrap 5 + Bootstrap Icons |
| Frontend logic | AngularJS 1.8.x with `ngRoute`, services, `$http` interceptor |
| Application logic | JavaScript |
| Backend | Node.js + Express.js (REST) |
| Database | **MongoDB Atlas + Mongoose** (instead of Firebase Realtime Database) |
| Authentication | **JWT + bcryptjs** (instead of Firebase Authentication) |
| API testing | Postman |
| Dev tools | `dotenv`, `cors`, `helmet`, `morgan`, `nodemon` |

> AngularJS 1.x is end-of-life, but it is a stated project requirement. The same ideas (services, REST, token auth) carry over to modern Angular.

---

## 4. Architecture

```mermaid
flowchart LR
    A[Browser<br/>AngularJS + Bootstrap] -- JSON over HTTP --> B[Express REST API]
    B --> C[JWT + Role Middleware]
    C --> D[Controllers]
    D --> E[(MongoDB Atlas)]
    B -. serves static files .-> A
```

Express serves the `client/` folder as static files, so there is **one server and no CORS setup** to worry about.

**Booking request flow:**

1. Player clicks a free slot and confirms.
2. AngularJS sends `POST /api/bookings` with the JWT in the header.
3. Express verifies the token, then checks the role is `player`.
4. The controller validates the date and slot and creates the booking.
5. The unique index guarantees that two people cannot get the same slot.
6. The API returns `201`, or `409` if someone else just took it.

---

## 5. Roles and Permissions

| Action | Player | Owner | Admin |
|---|:--:|:--:|:--:|
| Register, login, logout | ✅ | ✅ | ✅ (login only) |
| Browse, search, view court details and slots | ✅ | ✅ | ✅ |
| Book a court, view and cancel own bookings | ✅ | | |
| Add, edit, delete own courts | | ✅ (approved only) | |
| View bookings on own courts | | ✅ | |
| View users, approve owners, block users | | | ✅ |
| Enable or disable any court | | | ✅ |
| View and update own profile | ✅ | ✅ | ✅ |

**Account status (`users.status`):**

| Status | Meaning |
|---|---|
| `active` | Normal access |
| `pending` | Owner not yet approved. Can log in and sees a banner, but cannot add courts |
| `blocked` | Cannot log in |

Players register as `active`. Owners register as `pending`. The admin is created by the seed script.

---

## 6. Database Design

Three collections: **users**, **courts**, **bookings**.

> The original brief lists four groups including `facilities`. In this version the venue details (venue name, address, city) sit directly on the court. This keeps forms and queries simple. If asked: *"A court belongs to a venue; for this scope we embed the venue fields in the court document."*

### 6.1 ER diagram

```mermaid
erDiagram
    USERS ||--o{ COURTS : owns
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
    }
    COURTS {
        ObjectId _id
        ObjectId owner
        string name
        string sport
        string venueName
        string address
        string city
        string description
        array amenities
        string image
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
        ObjectId owner
        string courtName
        string venueName
        string city
        string date
        string startTime
        string endTime
        number price
        string status
    }
```

### 6.2 Schemas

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

**`models/Court.js`**

```js
const mongoose = require('mongoose');

const courtSchema = new mongoose.Schema({
  owner:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name:         { type: String, required: true, trim: true },          // "Court 1"
  sport:        { type: String, required: true,
                  enum: ['Badminton', 'Tennis', 'Football', 'Cricket', 'Basketball', 'Table Tennis', 'Squash', 'Other'] },
  venueName:    { type: String, required: true, trim: true },          // "Smash Arena"
  address:      { type: String, required: true },
  city:         { type: String, required: true, trim: true },
  description:  String,
  amenities:    [String],                                              // ['Parking', 'Floodlights']
  image:        String,                                                // image URL (optional)
  pricePerHour: { type: Number, required: true, min: 0 },
  openTime:     { type: String, default: '06:00' },                    // "HH:mm"
  closeTime:    { type: String, default: '22:00' },
  slotDuration: { type: Number, enum: [30, 60, 90, 120], default: 60 },// minutes
  isActive:     { type: Boolean, default: true }
}, { timestamps: true });

courtSchema.index({ sport: 1, city: 1, isActive: 1 });

module.exports = mongoose.model('Court', courtSchema);
```

**`models/Booking.js`**

```js
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  player:    { type: mongoose.Schema.Types.ObjectId, ref: 'User',  required: true },
  court:     { type: mongoose.Schema.Types.ObjectId, ref: 'Court', required: true },
  owner:     { type: mongoose.Schema.Types.ObjectId, ref: 'User',  required: true },

  // Snapshot of court info, so bookings still display if the court is later deleted
  courtName: String,
  venueName: String,
  city:      String,
  sport:     String,

  date:      { type: String, required: true },   // "YYYY-MM-DD"
  startTime: { type: String, required: true },   // "HH:mm"
  endTime:   { type: String, required: true },
  price:     { type: Number, required: true },
  status:    { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' }
}, { timestamps: true });

// Only ONE confirmed booking per court + date + start time.
// Cancelled bookings are ignored, so a cancelled slot can be booked again.
bookingSchema.index(
  { court: 1, date: 1, startTime: 1 },
  { unique: true, partialFilterExpression: { status: 'confirmed' } }
);

module.exports = mongoose.model('Booking', bookingSchema);
```

> Dates and times are stored as plain strings (`YYYY-MM-DD`, `HH:mm`). This avoids time-zone conversion bugs and keeps the logic easy to explain.

---

## 7. Business Rules

| # | Rule |
|---|---|
| 1 | Email is unique. Password has at least 6 characters. |
| 2 | Registration allows only `player` or `owner`. An `admin` can never be created through the API. |
| 3 | Owners are `pending` until the admin approves them; only `active` owners can add courts. |
| 4 | Blocked users cannot log in. |
| 5 | A court's `closeTime` must be after `openTime`. |
| 6 | A booking must use a valid generated slot of an active court. |
| 7 | Past dates and past times cannot be booked. |
| 8 | **One confirmed booking per court, date and start time** (unique partial index). |
| 9 | Players can cancel only their own bookings, and only before the start time. |
| 10 | Owners can edit or delete only their own courts. |
| 11 | Booking price = `pricePerHour × slotDuration / 60`, saved on the booking. |
| 12 | Only players can book; owners and admin cannot. |

---

## 8. API Specification

**Base URL:** `/api` · **Auth header:** `Authorization: Bearer <token>`

**Response shape:**

```json
{ "success": true,  "data": { } }
{ "success": false, "message": "Slot already booked" }
```

### 8.1 All 23 endpoints

| # | Method | Endpoint | Access | Purpose |
|---|---|---|---|---|
| 1 | POST | `/auth/register` | Public | Register as player or owner |
| 2 | POST | `/auth/login` | Public | Returns token and user |
| 3 | GET | `/auth/me` | Logged in | Current user |
| 4 | GET | `/profile` | Logged in | View profile |
| 5 | PUT | `/profile` | Logged in | Update name and phone |
| 6 | GET | `/courts` | Public | List and search active courts |
| 7 | GET | `/courts/cities` | Public | Distinct cities for the dropdown |
| 8 | GET | `/courts/:id` | Public | Court details |
| 9 | GET | `/courts/:id/slots?date=` | Public | Slot grid with availability |
| 10 | POST | `/owner/courts` | Approved owner | Add court |
| 11 | GET | `/owner/courts` | Owner | List own courts |
| 12 | PUT | `/owner/courts/:id` | Owner | Edit own court |
| 13 | DELETE | `/owner/courts/:id` | Owner | Delete own court |
| 14 | GET | `/owner/bookings` | Owner | Bookings on own courts |
| 15 | POST | `/bookings` | Player | Book a slot |
| 16 | GET | `/bookings/my` | Player | Own bookings |
| 17 | PATCH | `/bookings/:id/cancel` | Player | Cancel own booking |
| 18 | GET | `/admin/users` | Admin | List users (filter by role and status) |
| 19 | PATCH | `/admin/users/:id/approve` | Admin | Approve owner |
| 20 | PATCH | `/admin/users/:id/block` | Admin | Block or unblock a user |
| 21 | GET | `/admin/courts` | Admin | All courts with owner name |
| 22 | PATCH | `/admin/courts/:id/toggle` | Admin | Enable or disable a court |
| 23 | GET | `/admin/stats` | Admin | Totals for users, owners, courts, bookings |

> Logout is client-side: delete the token and redirect to login.

### 8.2 Key request and response examples

**Register**

```json
POST /api/auth/register
{ "name": "Rahul Mehta", "email": "rahul@mail.com", "password": "secret123", "phone": "9876543210", "role": "player" }
```

**Login response**

```json
{ "success": true, "data": {
    "token": "eyJhbGciOi...",
    "user": { "_id": "...", "name": "Rahul Mehta", "role": "player", "status": "active" } } }
```

**Slots response**

```json
GET /api/courts/665f.../slots?date=2026-12-10
{ "success": true, "data": { "date": "2026-12-10", "slots": [
    { "startTime": "06:00", "endTime": "07:00", "available": true },
    { "startTime": "07:00", "endTime": "08:00", "available": false } ] } }
```

**Create booking**

```json
POST /api/bookings
{ "courtId": "665f...", "date": "2026-12-10", "startTime": "18:00" }
```

### 8.3 Status codes

`200` OK · `201` Created · `400` Bad input · `401` Not logged in · `403` Wrong role, pending or blocked · `404` Not found · `409` Slot taken or email exists · `500` Server error

---

## 9. Backend Code Guide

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

app.use('/api/auth',     require('./routes/authRoutes'));
app.use('/api/profile',  require('./routes/profileRoutes'));
app.use('/api/courts',   require('./routes/courtRoutes'));
app.use('/api/owner',    require('./routes/ownerRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/admin',    require('./routes/adminRoutes'));

app.use(express.static(path.join(__dirname, '..', 'client')));   // serves the AngularJS app
app.use(require('./middleware/errorHandler'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`CourtMate running on http://localhost:${PORT}`));
```

**`config/db.js`**

```js
const mongoose = require('mongoose');
module.exports = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected');
  } catch (e) { console.error(e.message); process.exit(1); }
};
```

### 9.2 `middleware/auth.js`

```js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
  try {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.split(' ')[1] : null;
    if (!token) return res.status(401).json({ success: false, message: 'Please log in' });

    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(id);
    if (!user) return res.status(401).json({ success: false, message: 'User no longer exists' });
    if (user.status === 'blocked')
      return res.status(403).json({ success: false, message: 'Account blocked' });

    req.user = user;
    next();
  } catch (e) {
    res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

exports.authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role)
    ? next()
    : res.status(403).json({ success: false, message: 'Access denied' });

exports.approvedOwner = (req, res, next) =>
  req.user.status === 'active'
    ? next()
    : res.status(403).json({ success: false, message: 'Your account is awaiting admin approval' });
```

### 9.3 Route example: `routes/ownerRoutes.js`

```js
const router = require('express').Router();
const { protect, authorize, approvedOwner } = require('../middleware/auth');
const c = require('../controllers/ownerController');

router.use(protect, authorize('owner'));

router.get('/courts', c.myCourts);
router.post('/courts', approvedOwner, c.createCourt);
router.put('/courts/:id', approvedOwner, c.updateCourt);
router.delete('/courts/:id', c.deleteCourt);
router.get('/bookings', c.myBookings);

module.exports = router;
```

> **Route order matters** in `courtRoutes.js`: define `/cities` **before** `/:id`.

### 9.4 `controllers/authController.js`

```js
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const clean = (u) => ({ _id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role, status: u.status });

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone, role } = req.body;
    if (!name || !email || !password || password.length < 6)
      return res.status(400).json({ success: false, message: 'Name, email and a 6+ character password are required' });

    const safeRole = role === 'owner' ? 'owner' : 'player';   // never 'admin'
    if (await User.findOne({ email: email.toLowerCase() }))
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
    const user = await User.findOne({ email: (email || '').toLowerCase() }).select('+passwordHash');
    if (!user || !(await user.matchPassword(password || '')))
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    if (user.status === 'blocked')
      return res.status(403).json({ success: false, message: 'Account blocked. Contact admin.' });

    res.json({ success: true, data: { token: sign(user._id), user: clean(user) } });
  } catch (e) { next(e); }
};

exports.me = (req, res) => res.json({ success: true, data: clean(req.user) });
```

### 9.5 `utils/slots.js`

```js
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const toStr = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

exports.generateSlots = (openTime, closeTime, duration) => {
  const slots = [];
  for (let s = toMin(openTime); s + duration <= toMin(closeTime); s += duration)
    slots.push({ startTime: toStr(s), endTime: toStr(s + duration) });
  return slots;
};

exports.isPast = (date, time) => new Date(`${date}T${time}:00`) <= new Date();
exports.validDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
exports.escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
```

### 9.6 `controllers/courtController.js` (public browsing)

```js
const Court = require('../models/Court');
const Booking = require('../models/Booking');
const { generateSlots, isPast, validDate, escapeRegex } = require('../utils/slots');

// GET /api/courts?q=&sport=&city=&maxPrice=
exports.listCourts = async (req, res, next) => {
  try {
    const { q, sport, city, maxPrice } = req.query;
    const filter = { isActive: true };
    if (sport) filter.sport = sport;
    if (city) filter.city = new RegExp(`^${escapeRegex(city)}$`, 'i');
    if (maxPrice) filter.pricePerHour = { $lte: Number(maxPrice) };
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: rx }, { venueName: rx }, { address: rx }, { city: rx }];
    }
    const courts = await Court.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: courts });
  } catch (e) { next(e); }
};

// GET /api/courts/cities
exports.cities = async (req, res, next) => {
  try {
    const cities = await Court.find({ isActive: true }).distinct('city');
    res.json({ success: true, data: cities.sort() });
  } catch (e) { next(e); }
};

// GET /api/courts/:id
exports.getCourt = async (req, res, next) => {
  try {
    const court = await Court.findById(req.params.id).populate('owner', 'name');
    if (!court || !court.isActive)
      return res.status(404).json({ success: false, message: 'Court not found' });
    res.json({ success: true, data: court });
  } catch (e) { next(e); }
};

// GET /api/courts/:id/slots?date=YYYY-MM-DD
exports.getSlots = async (req, res, next) => {
  try {
    const { date } = req.query;
    if (!validDate(date)) return res.status(400).json({ success: false, message: 'Valid date required (YYYY-MM-DD)' });

    const court = await Court.findById(req.params.id);
    if (!court || !court.isActive)
      return res.status(404).json({ success: false, message: 'Court not found' });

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

### 9.7 `controllers/bookingController.js` (the core feature)

```js
const Court = require('../models/Court');
const Booking = require('../models/Booking');
const { generateSlots, isPast, validDate } = require('../utils/slots');

exports.createBooking = async (req, res, next) => {
  try {
    const { courtId, date, startTime } = req.body;
    if (!validDate(date) || !startTime)
      return res.status(400).json({ success: false, message: 'Court, date and time are required' });

    const court = await Court.findById(courtId);
    if (!court || !court.isActive)
      return res.status(404).json({ success: false, message: 'Court not available' });

    if (isPast(date, startTime))
      return res.status(400).json({ success: false, message: 'Cannot book a past slot' });

    const slot = generateSlots(court.openTime, court.closeTime, court.slotDuration)
      .find(s => s.startTime === startTime);
    if (!slot) return res.status(400).json({ success: false, message: 'Invalid time slot' });

    const booking = await Booking.create({
      player: req.user._id,
      court: court._id,
      owner: court.owner,
      courtName: court.name,
      venueName: court.venueName,
      city: court.city,
      sport: court.sport,
      date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      price: (court.pricePerHour * court.slotDuration) / 60
    });
    res.status(201).json({ success: true, data: booking });
  } catch (err) {
    // Fired by the unique partial index when two players hit the same slot
    if (err.code === 11000)
      return res.status(409).json({ success: false, message: 'Sorry, this slot was just booked. Please pick another.' });
    next(err);
  }
};

exports.myBookings = async (req, res, next) => {
  try {
    const list = await Booking.find({ player: req.user._id }).sort({ date: -1, startTime: -1 });
    res.json({ success: true, data: list });
  } catch (e) { next(e); }
};

exports.cancelBooking = async (req, res, next) => {
  try {
    const b = await Booking.findOne({ _id: req.params.id, player: req.user._id });
    if (!b) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (b.status === 'cancelled')
      return res.status(400).json({ success: false, message: 'Already cancelled' });
    if (isPast(b.date, b.startTime))
      return res.status(400).json({ success: false, message: 'Cannot cancel a booking that has started' });

    b.status = 'cancelled';
    await b.save();
    res.json({ success: true, data: b });
  } catch (e) { next(e); }
};
```

### 9.8 `controllers/ownerController.js`

```js
const Court = require('../models/Court');
const Booking = require('../models/Booking');

const FIELDS = ['name','sport','venueName','address','city','description','amenities',
                'image','pricePerHour','openTime','closeTime','slotDuration'];
const pick = (body) => FIELDS.reduce((o, k) => (body[k] !== undefined ? { ...o, [k]: body[k] } : o), {});

exports.myCourts = async (req, res, next) => {
  try { res.json({ success: true, data: await Court.find({ owner: req.user._id }).sort({ createdAt: -1 }) }); }
  catch (e) { next(e); }
};

exports.createCourt = async (req, res, next) => {
  try {
    const data = pick(req.body);
    if ((data.closeTime || '22:00') <= (data.openTime || '06:00'))
      return res.status(400).json({ success: false, message: 'Closing time must be after opening time' });
    const court = await Court.create({ ...data, owner: req.user._id });
    res.status(201).json({ success: true, data: court });
  } catch (e) { next(e); }
};

exports.updateCourt = async (req, res, next) => {
  try {
    const court = await Court.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id }, pick(req.body),
      { new: true, runValidators: true });
    if (!court) return res.status(404).json({ success: false, message: 'Court not found' });
    res.json({ success: true, data: court });
  } catch (e) { next(e); }
};

exports.deleteCourt = async (req, res, next) => {
  try {
    const court = await Court.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!court) return res.status(404).json({ success: false, message: 'Court not found' });
    res.json({ success: true, data: {} });
  } catch (e) { next(e); }
};

// GET /api/owner/bookings?date=
exports.myBookings = async (req, res, next) => {
  try {
    const filter = { owner: req.user._id };
    if (req.query.date) filter.date = req.query.date;
    const list = await Booking.find(filter).populate('player', 'name phone').sort({ date: -1, startTime: -1 });
    res.json({ success: true, data: list });
  } catch (e) { next(e); }
};
```

### 9.9 `controllers/adminController.js`

```js
const User = require('../models/User');
const Court = require('../models/Court');
const Booking = require('../models/Booking');

exports.users = async (req, res, next) => {
  try {
    const { role, status } = req.query;
    const filter = { role: { $ne: 'admin' } };
    if (role) filter.role = role;
    if (status) filter.status = status;
    res.json({ success: true, data: await User.find(filter).sort({ createdAt: -1 }) });
  } catch (e) { next(e); }
};

exports.approveOwner = async (req, res, next) => {
  try {
    const u = await User.findOneAndUpdate({ _id: req.params.id, role: 'owner' }, { status: 'active' }, { new: true });
    if (!u) return res.status(404).json({ success: false, message: 'Owner not found' });
    res.json({ success: true, data: u });
  } catch (e) { next(e); }
};

exports.toggleBlock = async (req, res, next) => {
  try {
    const u = await User.findById(req.params.id);
    if (!u || u.role === 'admin') return res.status(404).json({ success: false, message: 'User not found' });
    u.status = u.status === 'blocked' ? (u.role === 'owner' ? 'pending' : 'active') : 'blocked';
    await u.save();
    res.json({ success: true, data: u });
  } catch (e) { next(e); }
};

exports.courts = async (req, res, next) => {
  try { res.json({ success: true, data: await Court.find().populate('owner', 'name email').sort({ createdAt: -1 }) }); }
  catch (e) { next(e); }
};

exports.toggleCourt = async (req, res, next) => {
  try {
    const c = await Court.findById(req.params.id);
    if (!c) return res.status(404).json({ success: false, message: 'Court not found' });
    c.isActive = !c.isActive;
    await c.save();
    res.json({ success: true, data: c });
  } catch (e) { next(e); }
};

exports.stats = async (req, res, next) => {
  try {
    const [players, owners, pendingOwners, courts, bookings] = await Promise.all([
      User.countDocuments({ role: 'player' }),
      User.countDocuments({ role: 'owner' }),
      User.countDocuments({ role: 'owner', status: 'pending' }),
      Court.countDocuments(),
      Booking.countDocuments({ status: 'confirmed' })
    ]);
    res.json({ success: true, data: { players, owners, pendingOwners, courts, bookings } });
  } catch (e) { next(e); }
};
```

> A blocked owner who is unblocked returns to `pending`, so the admin must approve again. Change this line if you prefer otherwise.

### 9.10 Profile controller (short)

```js
exports.getProfile = (req, res) => res.json({ success: true, data: req.user });

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    if (name) req.user.name = name;
    if (phone !== undefined) req.user.phone = phone;
    await req.user.save();
    res.json({ success: true, data: req.user });
  } catch (e) { next(e); }
};
```

### 9.11 `middleware/errorHandler.js`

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

### 9.12 Seed script: `seed/seed.js`

Creates a ready-to-demo dataset:

| Data | Details |
|---|---|
| Admin | `admin@courtmate.com` / `Admin@123` |
| Owners | 2 approved, 1 pending |
| Players | 3 |
| Courts | 8 to 10 across 4 sports and 2 to 3 cities, with image URLs |
| Bookings | A few past and future ones |

Run `npm run seed`. It should clear the three collections first so it can be re-run before every demo.

---

## 10. Frontend Guide

### 10.1 `index.html` setup

```html
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
<link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.css" rel="stylesheet">
<link href="css/style.css" rel="stylesheet">

<script src="https://ajax.googleapis.com/ajax/libs/angularjs/1.8.3/angular.min.js"></script>
<script src="https://ajax.googleapis.com/ajax/libs/angularjs/1.8.3/angular-route.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
```

The page has a navbar (links change by role), an `<ng-view>` area, and a toast container.

### 10.2 `js/app.js`: routes, interceptor, guards

```js
angular.module('courtmate', ['ngRoute'])

.config(function ($routeProvider, $httpProvider) {
  $routeProvider
    .when('/',                       { templateUrl: 'views/home.html',             controller: 'HomeCtrl' })
    .when('/login',                  { templateUrl: 'views/login.html',            controller: 'AuthCtrl' })
    .when('/register',               { templateUrl: 'views/register.html',         controller: 'AuthCtrl' })
    .when('/courts',                 { templateUrl: 'views/courts.html',           controller: 'CourtsCtrl' })
    .when('/courts/:id',             { templateUrl: 'views/court-detail.html',     controller: 'CourtDetailCtrl' })
    .when('/player',                 { templateUrl: 'views/player-dashboard.html', controller: 'PlayerCtrl', roles: ['player'] })
    .when('/owner',                  { templateUrl: 'views/owner-dashboard.html',  controller: 'OwnerCtrl',  roles: ['owner'] })
    .when('/owner/courts/new',       { templateUrl: 'views/court-form.html',       controller: 'CourtFormCtrl', roles: ['owner'] })
    .when('/owner/courts/:id/edit',  { templateUrl: 'views/court-form.html',       controller: 'CourtFormCtrl', roles: ['owner'] })
    .when('/admin',                  { templateUrl: 'views/admin-dashboard.html',  controller: 'AdminCtrl',  roles: ['admin'] })
    .when('/profile',                { templateUrl: 'views/profile.html',           controller: 'ProfileCtrl', roles: ['player', 'owner', 'admin'] })
    .otherwise({ templateUrl: 'views/404.html' });

  $httpProvider.interceptors.push('authInterceptor');
})

// Attach token to every request; auto-logout on 401
.factory('authInterceptor', function ($q, $window, $location) {
  return {
    request: function (config) {
      const t = $window.localStorage.getItem('cm_token');
      if (t) config.headers.Authorization = 'Bearer ' + t;
      return config;
    },
    responseError: function (rej) {
      if (rej.status === 401) { $window.localStorage.clear(); $location.path('/login'); }
      return $q.reject(rej);
    }
  };
})

// Route guard by role
.run(function ($rootScope, $location, AuthService) {
  $rootScope.$on('$routeChangeStart', function (e, next) {
    const roles = next.$$route && next.$$route.roles;
    if (!roles) return;
    const user = AuthService.getUser();
    if (!user) { e.preventDefault(); $location.path('/login'); }
    else if (!roles.includes(user.role)) { e.preventDefault(); $location.path('/'); }
  });
});
```

### 10.3 `AuthService` (core of the frontend)

```js
angular.module('courtmate').factory('AuthService', function ($http, $window, $location) {
  const save = (d) => {
    $window.localStorage.setItem('cm_token', d.token);
    $window.localStorage.setItem('cm_user', JSON.stringify(d.user));
  };
  return {
    login:    (cred) => $http.post('/api/auth/login', cred).then(r => { save(r.data.data); return r.data.data.user; }),
    register: (data) => $http.post('/api/auth/register', data).then(r => { save(r.data.data); return r.data.data.user; }),
    logout:   () => { $window.localStorage.clear(); $location.path('/login'); },
    getUser:  () => JSON.parse($window.localStorage.getItem('cm_user') || 'null'),
    isLoggedIn: () => !!$window.localStorage.getItem('cm_token'),
    homePath: (u) => ({ player: '/player', owner: '/owner', admin: '/admin' })[u.role]
  };
});
```

### 10.4 Services (all small)

| Service | Methods |
|---|---|
| `AuthService` | `login`, `register`, `logout`, `getUser`, `isLoggedIn`, `homePath` |
| `CourtService` | `list(params)`, `get(id)`, `slots(id, date)`, `cities()` |
| `BookingService` | `create(body)`, `mine()`, `cancel(id)` |
| `OwnerService` | `courts()`, `create`, `update`, `remove`, `bookings(date)` |
| `AdminService` | `users(params)`, `approve(id)`, `block(id)`, `courts()`, `toggleCourt(id)`, `stats()` |
| `ToastService` | `success(msg)`, `error(msg)` |

### 10.5 Controllers and what each page does

| Controller | Behaviour |
|---|---|
| `HomeCtrl` | Hero with search box; loads 6 featured courts |
| `AuthCtrl` | Login and register forms with validation messages; role choice (Player or Owner) on register; redirects by role after login |
| `CourtsCtrl` | Search bar and button, dropdown filters (sport, city, max price), court cards, empty state |
| `CourtDetailCtrl` | Court info, date picker (`min` = today), slot grid, summary, Confirm Booking |
| `PlayerCtrl` | Upcoming and past booking tables, Cancel button with confirmation |
| `OwnerCtrl` | Pending banner if not approved; my courts table (edit, delete); bookings table with date filter |
| `CourtFormCtrl` | One form for add and edit (court and venue fields) |
| `AdminCtrl` | Stat cards; users table (approve, block); courts table (enable or disable) |
| `ProfileCtrl` | View and edit name and phone; email and role shown read-only |

### 10.6 Booking flow on the court detail page

1. User picks a **date** (default: today).
2. Page calls `CourtService.slots(id, date)` and renders slot buttons: green = available, grey = taken or past.
3. Click a slot, then a summary shows court, date, time and price.
4. **Confirm Booking**:
   - Not logged in: go to `/login`.
   - Owner or admin: show "Only players can book".
   - Player: call `BookingService.create`.
5. Success shows a toast and redirects to `/player`.
6. Error `409` shows an error toast and reloads the slot grid.

---

## 11. UI Plan

### 11.1 Required UI checklist

- [ ] Navigation bar (links change by role, collapses on mobile)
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

### 11.2 Design tokens

| Token | Value |
|---|---|
| Primary | `#16A34A` (green) |
| Primary dark | `#15803D` |
| Accent | `#F59E0B` |
| Text | `#111827` |
| Muted | `#6B7280` |
| Page background | `#F8FAFC` |
| Cards | 12px radius, soft shadow |
| Font | Poppins or Inter |

Override Bootstrap's primary colour with CSS variables in `style.css`. Spend extra design time only on the **court cards** and the **slot grid**; everything else uses plain Bootstrap tables and forms.

### 11.3 Polish that scores well (cheap to do)

- Spinner while loading, and an empty-state message when a list is empty.
- Toast after every action; confirm modal before cancel, delete and block.
- Coloured status badges: green `confirmed`, red `cancelled`, amber `pending`.
- A simple 404 page.
- Check at 375px, 768px and 1280px widths.

---

## 12. Folder Structure

```
courtmate/
├── server/
│   ├── config/db.js
│   ├── models/          User.js · Court.js · Booking.js
│   ├── controllers/     auth · profile · court · owner · booking · admin
│   ├── routes/          auth · profile · court · owner · booking · admin
│   ├── middleware/      auth.js · errorHandler.js
│   ├── utils/slots.js
│   ├── seed/seed.js
│   └── app.js
├── client/
│   ├── index.html
│   ├── css/style.css
│   ├── js/
│   │   ├── app.js
│   │   ├── services/       auth · court · booking · owner · admin · toast
│   │   └── controllers/    home · auth · courts · courtDetail · player · owner · courtForm · admin · profile
│   └── views/              home · login · register · courts · court-detail ·
│                           player-dashboard · owner-dashboard · court-form ·
│                           admin-dashboard · profile · 404
├── postman/CourtMate.postman_collection.json
├── docs/                   er-diagram.png · architecture.png · screenshots/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 13. Setup

**Install**

```bash
mkdir courtmate && cd courtmate
npm init -y
npm i express mongoose dotenv cors helmet morgan bcryptjs jsonwebtoken
npm i -D nodemon
```

**`.env.example`**

```
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/courtmate
JWT_SECRET=replace_with_a_long_random_string
TZ=Asia/Kolkata
```

> `TZ` matters if you ever deploy: cloud servers default to UTC, which would make "past slot" checks wrong for Indian time.

**`package.json` scripts**

```json
"scripts": {
  "start": "node server/app.js",
  "dev": "nodemon server/app.js",
  "seed": "node server/seed/seed.js"
}
```

**Security basics (all included above):**

- Passwords hashed with bcrypt; `passwordHash` never returned.
- JWT secret in `.env`, and `.env` listed in `.gitignore`.
- Role chosen at registration is whitelisted.
- Every owner update and delete filters by `owner: req.user._id`.
- Search input is regex-escaped.
- Generic login error message.

---

## 14. Testing

### 14.1 Postman setup

One collection with folders: **Auth · Profile · Courts · Owner · Bookings · Admin**.

- Collection variables: `baseUrl`, `playerToken`, `ownerToken`, `adminToken`.
- On each login request, save the token with a test script:

```js
pm.collectionVariables.set('playerToken', pm.response.json().data.token);
```

- Export the collection into `postman/` and commit it.

### 14.2 Test cases (run all before the demo)

| # | Test | Expected |
|---|---|---|
| 1 | Register new player | 201 and token |
| 2 | Register duplicate email | 409 |
| 3 | Register with `role: "admin"` | Account is created as `player` |
| 4 | Login with wrong password | 401 |
| 5 | Pending owner adds a court | 403 |
| 6 | Admin approves owner; owner adds a court | 201 |
| 7 | Player calls an owner endpoint | 403 |
| 8 | Protected route with no token | 401 |
| 9 | Get slots for a date | Correct slot list |
| 10 | Book an available slot | 201 |
| 11 | Book the same slot again | **409** |
| 12 | Book a past date | 400 |
| 13 | Cancel own booking, then rebook the slot | 200, then 201 |
| 14 | Owner edits another owner's court | 404 |
| 15 | Admin blocks a user; that user logs in | 403 |
| 16 | Search with sport, city and price filters | Correct results |

### 14.3 Manual UI checks

- [ ] A player opening `/admin` gets redirected
- [ ] Page refresh keeps the user logged in
- [ ] Logout clears everything
- [ ] Mobile layout works on every page
- [ ] No console errors

---

## 15. 8-Day Build Plan

| Day | Work | Done when |
|---|---|---|
| **1** | Project setup, Atlas cluster, 3 models, `app.js`, error handler, seed script | Server runs; seed fills the database |
| **2** | Register, login, `/me`, JWT and role middleware, profile APIs | Postman tests 1 to 4, 7 and 8 pass |
| **3** | Owner court CRUD, public list with search and filters, cities endpoint | Tests 5, 6, 14 and 16 pass |
| **4** | Slot generation, slots endpoint, create and cancel booking, owner bookings | Tests 9 to 13 pass |
| **5** | Admin APIs (users, approve, block, courts, toggle, stats); finish and export Postman collection | Test 15 passes; all 16 pass |
| **6** | Frontend: `index.html`, navbar, routes, guards, interceptor, services, toast, login and register, courts list, court detail with booking | A player can book from the browser |
| **7** | Player, owner and admin dashboards; court form; profile page | All three roles complete their flows |
| **8** | Responsive fixes, loading and empty states, validation messages, 404, README, diagrams, demo rehearsal | Manual checklist ticked; demo run succeeds twice |

**If you fall behind, cut in this order:** the `/courts/cities` endpoint (use a typed city box), the admin stats cards, the owner date filter. **Never cut** the booking engine, the role guards or the owner approval.

**Tip:** build and test the booking engine (Day 4) before anything visual. It is the riskiest part; everything else is routine CRUD.

---

## 16. Demo Script (about 5 minutes)

1. **Admin** logs in and shows the stats cards.
2. In a second window, **register a new owner**. The dashboard shows "Awaiting approval".
3. **Admin** approves that owner from the users table.
4. **Owner** refreshes and adds a court (venue, sport, price, hours, slot length).
5. **Player** logs in, searches by sport and city, and opens the court.
6. Player picks a date and books **6 PM**; a toast confirms.
7. **A second player** opens the same court and date: 6 PM is greyed out. In Postman, send the same booking request to show the `409`.
8. First player **cancels**; the slot turns green again.
9. **Owner** dashboard shows the booking and cancellation.
10. **Admin** blocks a user; that user's login fails.
11. Show the Postman collection and the folder structure.

---

## 17. Viva Q&A

| Question | Short answer |
|---|---|
| Why MongoDB, not Firebase? | Full control of the backend and schema with a standard Express REST architecture, instead of depending on a managed service. |
| Why not SQL? | Flexible documents, quick to model, schema validation via Mongoose, and this app has few complex joins. |
| Why three collections, not four? | Venue details are embedded in the court document because each court is listed under one venue; this keeps queries and forms simple at this scope. |
| How does authentication work? | Password is hashed with bcrypt. On login the server signs a JWT; the client stores it and sends it in the Authorization header; middleware verifies it on every protected request. |
| How does logout work with JWT? | The token is stateless, so logout deletes it on the client; the 7-day expiry limits its lifetime. |
| How are roles enforced? | `protect` identifies the user and `authorize('owner')` checks the role on the server. The frontend guards only improve the experience. |
| How do you prevent double booking? | A unique partial index on court, date and start time for confirmed bookings. If two requests arrive together, the second fails with a duplicate-key error, which I return as `409`. |
| Why a partial index? | So cancelled bookings do not block the slot from being booked again. |
| How is the slot grid built? | From the court's open time, close time and slot length; then slots with confirmed bookings, or already in the past, are marked unavailable. |
| Why store dates and times as strings? | It avoids time-zone conversion bugs; slots are local wall-clock times. |
| Why store court name and venue on the booking? | A snapshot, so booking history still displays correctly even if the court is later deleted. |
| What is the interceptor for? | It attaches the token to every request and logs the user out automatically on a `401`. |
| Why owner approval? | It gives the admin real control and prevents fake listings. |
| What would you add next? | Online payments, email confirmations, reviews, a map view, and migrating the frontend to modern Angular. |

---

## 18. Definition of Done

- [ ] All three roles complete their full flows without errors
- [ ] Double booking is impossible (checked with two accounts)
- [ ] All 16 Postman tests pass, and the collection is exported
- [ ] Passwords hashed, routes protected, inputs checked
- [ ] UI responsive on mobile, tablet and desktop; no console errors
- [ ] Seed script gives a clean, good-looking demo dataset
- [ ] README has setup steps, `.env.example`, feature list, API list and screenshots
- [ ] ER diagram and architecture diagram ready
- [ ] Demo rehearsed at least twice
- [ ] Code pushed to GitHub with a clear commit history
