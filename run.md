# CourtMate — Terminal Commands (`run.md`)

Quick copy-paste commands to run, seed, and test CourtMate from PowerShell or VS Code Terminal.

---

## 1. Go to Project Directory
```powershell
cd d:\CourtMate
```

---

## 2. Start the App (Normal / Demo Run)

Your `.env` and MongoDB Atlas demo data are already configured, so just start the server:

```powershell
# Recommended (auto-restarts when code changes)
npm run dev
```

Or run without auto-reload:
```powershell
npm start
```

Then open in your browser:
- **Web App:** `http://localhost:5000`
- **Stop Server:** Press `Ctrl + C` in the terminal

---

## 3. Reset / Re-Seed Fresh Demo Data

Run this before every demo or after running integration tests to reset `users`, `courts`, and `bookings`:

```powershell
npm run seed
```

### Seeded Demo Logins (All Use Password `Password123`)
| Role | Login ID (Email) | Password | Status |
|---|---|---|---|
| **Admin** | `admin@courtmate.com` | `Password123` | `active` |
| **Approved Owner 1** | `owner@courtmate.com` | `Password123` | `active` |
| **Approved Owner 2** | `owner2@courtmate.com` | `Password123` | `active` |
| **Pending Owner** | `pending.owner@courtmate.com` | `Password123` | `pending` |
| **Player 1** | `player@courtmate.com` | `Password123` | `active` |
| **Player 2** | `player2@courtmate.com` | `Password123` | `active` |
| **Player 3** | `player3@courtmate.com` | `Password123` | `active` |

---

## 4. Run Automated Tests

```powershell
# Fast unit, middleware, and Express HTTP layer checks (11 tests)
npm test

# Full 23-endpoint & 409 double-booking test against MongoDB Atlas (4 suites)
npm run test:integration

# Re-seed clean demo data after integration tests
npm run seed
```

---

## 5. Fresh Machine Setup (Only If Moving to Another PC)

```powershell
cd d:\CourtMate
npm install
copy .env.example .env
# Edit .env with your MONGO_URI and JWT_SECRET, then:
npm run seed
npm run dev
```
