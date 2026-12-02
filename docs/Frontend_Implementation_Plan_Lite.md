# CourtMate (Lite Version) — Complete Frontend Implementation & Design Plan

> **Scope:** HTML5 · CSS3 · Bootstrap 5.3.3 · Bootstrap Icons 1.11.3 · AngularJS 1.8.3 (`ngRoute`)  
> **Aligned With:** [CourtMate_Final_Plan_Lite.md](../CourtMate_Final_Plan_Lite.md) (23 Backend Endpoints · 9 Controllers · 11 Views + 404)  
> **Objective:** Deliver a cohesive, responsive, athletic-modern web application with clear navigation, role-based workspaces, crisp color hierarchy, purposeful CSS3 motion/transitions, and a scalable file structure—explained entirely without code.

---

## 1. Visual Design System, Theme & Aesthetics

### 1.1 Design Personality
**Editorial Botanical & Luxury Sport (`#15210D` Deep Forest + `#21002F` Deep Aubergine on Warm Cream `#F6F3EC`):** Pairs an airy linen canvas, crisp ivory cards, pill-shaped CTAs, and an arch-framed split hero with an editorial serif display font (`Playfair Display`) and crisp geometric UI typography (`Plus Jakarta Sans`).

### 1.2 Color Palette & Semantic Tokens

| Token Role | Color Name | Hex / Value | Usage |
|---|---|---|---|
| **Primary Brand** | Deep Forest Green | `#15210D` | Primary pill CTAs, active tabs, headings, logo mark, focus accents |
| **Primary Hover** | Rich Canopy | `#243817` | Button hover states and subtle depth elevation |
| **Secondary Accent** | Deep Aubergine Purple | `#21002F` | Selected slots, price tags, hero italic highlights, editorial badges |
| **Soft Botanical Tint** | Sage Mint | `#E3EBDD` / `#EFF4EB` | Available slot idle tint, active nav pills, success badges |
| **Soft Aubergine Tint** | Pale Lavender | `#F3EBF7` | Hero micro-badge, active role cards, secondary highlights |
| **Page Canvas** | Warm Cream Linen | `#F6F3EC` | Main viewport background & translucent sticky navbar |
| **Card Surface** | Crisp Ivory / White | `#FFFFFF` / `#FCFBF8` | Court cards, booking panels, tables, auth forms |
| **Hairline Border** | Warm Stone | `#E4DED1` | Card outlines, table dividers, form inputs |
| **Secondary Text** | Olive Slate | `#585C52` / `#73776C` | Venue addresses, slot durations, metadata labels |
| **Success State** | Forest Sage | `#15210D` on `#E3EBDD` | `confirmed` booking badge, `active` user/court badge |
| **Warning State** | Ochre Gold | `#B45309` on `#FEF3C7` | `pending` owner banner and badge |
| **Danger State** | Burgundy Crimson | `#9F1239` on `#FFE4E6` | `cancelled` / `blocked` / disabled badges, delete/block confirmations |
| **Disabled / Past** | Warm Stone | `#9CA095` on `#EDE9DF` | Booked or past slots (paired with lock icons and strikethrough) |

### 1.3 Sport Category Pill Colors
Each sport displayed on court cards receives a soft editorial pill harmonized with the Warm Cream canvas:
- **Badminton**: Slate Blue tint (`#E8EEF6` / `#1E3A5F`)
- **Tennis**: Botanical Sage tint (`#E3EBDD` / `#15210D`)
- **Football**: Deep Canopy tint (`#DCE8DE` / `#1A3B24`)
- **Cricket**: Warm Ochre tint (`#F8EED8` / `#78420C`)
- **Basketball**: Terracotta tint (`#F9E6DC` / `#8C2D12`)
- **Table Tennis / Squash / Other**: Soft Aubergine (`#F3EBF7` / `#21002F`), Teal, and Warm Stone tints

### 1.4 Typography System (Google Fonts)
- **Display & Page Headlines (`Playfair Display`, weights 600, 700, italic 600)**: Editorial serif contrast on hero display (`h1`, `h2`, `.cm-serif`) and avatar initials.
- **UI, Cards, Forms & Controls (`Plus Jakarta Sans`, weights 400–700)**: Geometric clarity across court cards, booking tables, buttons, and slot pills.
- **Tabular Figures (`tabular-nums`)**: Applied to all prices (`₹/hr`), time-slot windows (`18:00–19:00`), and KPI stat totals so numbers align cleanly across rows.

### 1.5 Professional Iconography (Bootstrap Icons 1.11.3)
- **Brand & Navigation**: `bi-trophy-fill` (logo mark), `bi-compass` (Browse Courts), `bi-speedometer2` (Dashboard), `bi-person-circle` (Profile), `bi-box-arrow-right` (Logout).
- **Discovery & Court Metadata**: `bi-search`, `bi-geo-alt-fill` (city/address), `bi-currency-rupee`, `bi-clock` (open–close hours), `bi-hourglass-split` (slot duration), `bi-funnel` (filters), `bi-check2-circle` (amenities).
- **Booking & Slot States**: `bi-calendar3` (date picker), `bi-check-circle-fill` (available/confirmed), `bi-lock-fill` (already booked), `bi-clock-history` (past time), `bi-x-circle` (cancel).
- **Owner & Admin Controls**: `bi-plus-lg`, `bi-pencil-square`, `bi-trash3`, `bi-shield-check`, `bi-person-check-fill`, `bi-slash-circle`, `bi-toggle-on` / `bi-toggle-off`.

---

## 2. Motion, Transitions & Micro-Interaction Plan

All animations use **pure CSS3 transitions and `@keyframes`** (no extra animation JS libraries) for fast performance, zero digest-cycle overhead, and clean maintainability:

1. **Page View Transition**: Every `<ng-view>` mount triggers a smooth fade + upward settle (`opacity` + `8px` vertical slide over `220ms`, `cubic-bezier(0.16, 1, 0.3, 1)`).
2. **Interactive Card Lift**: Court cards and KPI stat cards subtly elevate on hover (`-4px` Y-translate + soft shadow bloom over `200ms`); court card thumbnails perform a gentle `1.04x` zoom inside an `overflow: hidden` rounded frame.
3. **Time-Slot Button Tactility**:
   - **Available slot**: Soft sage tint (`#EFF4EB`), `150ms` hover lift + Forest Green (`#15210D`) border highlight.
   - **Selected slot**: Smooth transition to solid Deep Aubergine (`#21002F`) fill with warm ivory text, subtle focus ring glow, and smooth reveal of the Booking Summary card.
   - **Unavailable / Past slot**: Flat muted surface, zero hover transform, `cursor: not-allowed`, paired with a lock or past icon.
4. **Skeleton Loading States**: Shimmering gradient placeholder cards on `/courts`, `/courts/:id`, and dashboards while API requests are in flight, preventing sudden layout shifts.
5. **Feedback & Overlay Transitions**:
   - **Toast Notifications**: Slide-in from top-right (`240ms`), auto-dismiss fade-out after ~3.5 seconds, dismissible via close button.
   - **Confirmation Modals**: Standard Bootstrap 5 fade + scale transition for destructive actions (cancel booking, delete court, block user).
   - **Button Submission Feedback**: Submit buttons transition cleanly into a disabled state with an inline Bootstrap spinner, blocking accidental double clicks.
6. **Reduced-Motion Accessibility**: Wrapped with a `prefers-reduced-motion: reduce` rule that disables motion translations for accessibility compliance.

---

## 3. Scalable Frontend Architecture & Folder Structure

### 3.1 File Organization (`client/`)

```text
client/
├── index.html                           # App shell: fonts, CDN CSS/JS, sticky navbar, <ng-view>, toast stack, confirm modal, footer
├── css/
│   └── style.css                        # CSS variables (tokens), layout rules, component styles, animations, responsive media queries
├── js/
│   ├── app.js                           # 'courtmate' module, 11 routes + 404, authInterceptor, route guard, live /auth/me session sync
│   ├── services/                        # Thin HTTP & UI utility services (1 responsibility per file)
│   │   ├── auth.service.js              # Register, login, logout, refreshMe, get/updateProfile, token/user storage, homePath
│   │   ├── court.service.js             # List/search courts, distinct cities, single court detail, date slots
│   │   ├── booking.service.js           # Create booking, fetch player's bookings, cancel booking
│   │   ├── owner.service.js             # Owner courts CRUD + owner bookings feed
│   │   ├── admin.service.js             # User list, approve owner, block/unblock user, all courts, toggle court, stats
│   │   └── toast.service.js             # Non-blocking success/error/info Bootstrap toast notifications + confirm modal trigger
│   └── controllers/                     # View-model state & user interaction handlers
│       ├── nav.ctrl.js                  # Navbar reactive user state, active route detection, mobile collapse auto-close
│       ├── home.ctrl.js                 # Hero search redirect + 6 featured courts + skeleton loading
│       ├── auth.ctrl.js                 # Login & Register forms, role selector toggle, returnUrl support, inline validation
│       ├── courts.ctrl.js               # Search bar, dropdown filters (sport, city, maxPrice), active filter chips, reset
│       ├── courtDetail.ctrl.js          # Court info, date picker (min=today), slot grid, booking summary, 409 conflict refresh
│       ├── player.ctrl.js               # Upcoming vs Past tabs/sections, booking stats strip, cancel confirmation modal
│       ├── owner.ctrl.js                # Live status sync, pending banner, own courts table, bookings table + date filter
│       ├── courtForm.ctrl.js            # Shared Add/Edit court form, amenity chip selector, live preview of hours & slot math
│       ├── admin.ctrl.js                # 5 KPI stat cards, filterable users table, approve/block modals, courts toggle table
│       └── profile.ctrl.js              # View/edit name & phone, read-only role/email/status badges
└── views/
    ├── home.html
    ├── login.html
    ├── register.html
    ├── courts.html
    ├── court-detail.html
    ├── player-dashboard.html
    ├── owner-dashboard.html
    ├── court-form.html
    ├── admin-dashboard.html
    ├── profile.html
    └── 404.html
```

### 3.2 Scalability & Clean-Code Practices (Without Over-Engineering)
- **CSS Custom Properties**: Every color, border radius, shadow, and transition duration is defined once at the root of `style.css`, making theme updates instant across all 11 views.
- **Single Source of Auth State**: `AuthService` is the sole reader/writer of `localStorage` (`cm_token`, `cm_user`). Controllers never read `localStorage` directly.
- **Live Session Sync Fix**: On app startup (and when entering `/owner`), if a token exists, `AuthService.refreshMe()` calls `GET /api/auth/me` so an owner approved by the admin sees their updated `active` status immediately upon refresh rather than getting stuck with stale `localStorage` data.
- **Global HTTP Interceptor (`authInterceptor`)**:
  - Automatically attaches `Authorization: Bearer <token>` to every `/api/*` request.
  - Intercepts `401 Unauthorized` globally → clears local storage, shows a session-expired toast, and redirects to `/login` (unless already on `/login` or `/register`).
- **Centralized Route Guards (`$rootScope.$on('$routeChangeStart')`)**:
  - Unauthenticated users visiting protected routes are redirected to `/login` (preserving `returnUrl` when returning from a court booking).
  - Authenticated users visiting wrong-role routes (e.g., player visiting `/admin`) are redirected safely to their own `homePath`.
  - Already-logged-in users visiting `/login` or `/register` redirect automatically to their dashboard.

---

## 4. Navigation Architecture & Global Shell

### 4.1 Role-Dynamic Top Navbar (`index.html` + `nav.ctrl.js`)
Sticky dark slate header (`#0F172A`) with subtle backdrop blur, responsive hamburger drawer on `< 992px`, and automatic collapse after mobile link click.

| User State | Left Links | Right Actions |
|---|---|---|
| **Guest (Not Logged In)** | Brand Logo (`/`), Browse Courts (`/courts`) | Login (`/login`), Sign Up CTA button (`/register`) |
| **Player (`active`)** | Brand Logo, Browse Courts (`/courts`), My Bookings (`/player`) | User Badge + Dropdown (`Profile`, `Logout`) |
| **Owner (`pending` or `active`)** | Brand Logo, Browse Courts (`/courts`), Owner Studio (`/owner`) | Status Pill (`Pending` / `Active`), User Dropdown (`Profile`, `Logout`) |
| **Admin** | Brand Logo, Browse Courts (`/courts`), Admin Console (`/admin`) | Admin Badge, User Dropdown (`Profile`, `Logout`) |

- **Active Route Highlight**: Current section link receives an Emerald pill/underline indicator.

### 4.2 Global UI Overlays (Always Available in `index.html`)
- **Toast Stack (Top-Right Fixed)**: Displays API confirmation (`"Booking confirmed!"`, `"Owner approved"`) and error messages (`"Slot already booked"`).
- **Reusable Confirmation Modal**: Clean Bootstrap modal shared across pages for destructive actions (`Cancel Booking`, `Delete Court`, `Block / Unblock User`)—replacing native browser `confirm()` popups.
- **Minimal Footer**: Brand mark, quick role-safe links, and project attribution (`CourtMate — Sports Court Booking Platform`).

---

## 5. Complete Page-by-Page Design & Interaction Plan (All 11 Views + 404)

### Page 1: Home / Landing Page (`/` — `views/home.html` · `HomeCtrl`)
- **Access**: Public.
- **Layout & Sections**:
  1. **Hero Banner**: Full-width deep slate-to-emerald gradient backdrop with subtle geometric court-line accent, bold headline (*"Book Your Game. Play Without Calls."*), short value proposition, and an elevated **Quick Search Bar** (keyword input + sport dropdown + `Find Courts` CTA redirecting to `/courts?q=...&sport=...`).
  2. **How It Works (3-Step Strip)**: Clean 3-column icon cards (`1. Search Nearby Courts` → `2. Pick a Live Time Slot` → `3. Confirm & Play`).
  3. **Featured Courts Grid**: Top 6 active courts loaded from `GET /api/courts`, rendered in a responsive 3-column desktop / 2-column tablet / 1-column mobile grid with `View All Courts` link.
  4. **Owner Callout Strip**: Compact bottom card inviting venue owners to list courts (`/register?role=owner`).
- **States**: 6 skeleton cards while loading; graceful empty fallback if DB has no active courts yet.

### Page 2: Login Page (`/login` — `views/login.html` · `AuthCtrl`)
- **Access**: Public (logged-in users redirect to their role dashboard).
- **Layout**: Centered compact card (`max-width: 440px`) on soft `#F8FAFC` canvas with brand icon header.
- **Form Fields & Controls**:
  - Email input (type `email`, required)
  - Password input with show/hide eye toggle (`bi-eye` / `bi-eye-slash`)
  - Primary submit button with loading spinner + disable lock
  - Inline alert banner for server `401` / `403` (`"Account blocked"`) errors
  - Bottom switch link: *"New to CourtMate? Create an account"* → `/register`
- **Behavior**: On success, saves token + user, shows welcome toast, and routes either to stored `returnUrl` (e.g., returning to `/courts/:id` to finish booking) or `AuthService.homePath(user)`.

### Page 3: Registration Page (`/register` — `views/register.html` · `AuthCtrl`)
- **Access**: Public.
- **Layout**: Centered card (`max-width: 480px`) matching Login visual language.
- **Form Fields & Controls**:
  - **Visual Role Selector Cards (2 side-by-side clickable cards)**:
    - *I'm a Player* (Instant access to book courts)
    - *I'm a Court Owner* (List courts — notes *"Requires admin approval before adding courts"*)
  - Full Name (required)
  - Email (required, valid format)
  - Phone Number (optional/recommended, numeric pattern hint)
  - Password (minimum 6 characters with live character-count/strength hint)
- **Behavior**: Registers via `POST /api/auth/register`. Players route to `/courts` or `/player`; new owners route to `/owner` where the pending-approval banner greets them immediately.

### Page 4: Browse & Search Courts (`/courts` — `views/courts.html` · `CourtsCtrl`)
- **Access**: Public.
- **Layout**:
  1. **Page Header + Sticky Filter Bar**:
     - Keyword Search Input + Search Button (`q`)
     - Sport Dropdown (`All Sports` + 8 enum sports)
     - City Dropdown (dynamically loaded from `GET /api/courts/cities`)
     - Max Price Dropdown / Input (`Any Price`, `≤ ₹500`, `≤ ₹1000`, `≤ ₹1500`, `≤ ₹2000`)
     - `Clear Filters` button (shown when any filter is active)
  2. **Results Summary Strip**: Shows total matching courts and active filter chips.
  3. **Responsive Court Card Grid** (3 cols desktop / 2 cols tablet / 1 col mobile):
     - Top image banner (`16:9` aspect ratio with clean fallback placeholder graphic if `image` URL is missing or fails to load) + floating top-left **Sport Pill** + top-right **Price Badge** (`₹XXX/hr`).
     - Card body: Court Name, Venue Name, City & Address with `bi-geo-alt-fill`, compact amenity tags (up to 3 + `+N more`), and Operating Hours (`openTime – closeTime`).
     - Card footer: Full-width `View Slots & Book` button → `/courts/:id`.
- **States**: 6 skeleton cards during fetch; clean illustrated empty state (*"No courts match these filters"* + `Reset Filters` button).

### Page 5: Court Detail & Slot Booking (`/courts/:id` — `views/court-detail.html` · `CourtDetailCtrl`)
- **Access**: Public (browsing); booking action gated to logged-in `player`.
- **Layout**: Two-column desktop split (Left `7/12` Court Showcase, Right `5/12` Sticky Booking Console); stacks cleanly on mobile.
- **Left Column (Venue & Court Details)**:
  - Breadcrumb (`Courts / City / Court Name`)
  - Large rounded hero photo (with clean fallback)
  - Sport pill, Court Title, Venue Name, Address & City, Managed-by Owner name
  - Quick Spec Strip: Price per hour, Opening–Closing hours, Slot duration (`30 / 60 / 90 / 120 mins`)
  - Description block & Amenity icon checklist (`Parking`, `Floodlights`, etc.)
- **Right Column (Interactive Slot Selector & Booking Card)**:
  - **Date Picker**: HTML5 date input defaulted to today with `min` attribute set to today's local date (prevents picking past dates).
  - **Slot Status Legend**: Available (Mint/Green), Selected (Solid Emerald), Booked/Past (Muted Gray + icon).
  - **Time-Slot Grid**: Responsive 2–3 column pill grid rendered from `GET /api/courts/:id/slots?date=`.
  - **Live Booking Summary Box** (animates open once a slot is clicked):
    - Displays Selected Date, Time Window (`startTime – endTime`), Duration, and Calculated Price (`pricePerHour * slotDuration / 60`).
  - **Confirm Booking CTA Button**:
    - Guest → Prompt/Redirect to `/login` (preserving return path to this court).
    - Logged in as `owner` or `admin` → Inline info alert (*"Only player accounts can book courts"*), button disabled.
    - Logged in as `player` → Calls `POST /api/bookings`.
- **Conflict & Post-Booking Handling**:
  - `201 Created`: Success toast + redirect to `/player`.
  - `409 Conflict`: Error toast (*"This slot was just booked by someone else"*) + clears selection + automatically refreshes the slot grid so the taken slot turns muted immediately.
  - `404`: Shows friendly *"Court not found or currently unavailable"* state with button back to `/courts`.

### Page 6: Player Dashboard (`/player` — `views/player-dashboard.html` · `PlayerCtrl`)
- **Access**: `player` role only.
- **Layout**:
  1. **Header & Quick Stat Strip**: Welcome header + `Book New Court` CTA button; 3 mini KPI cards (`Total Bookings`, `Upcoming Confirmed`, `Cancelled`).
  2. **Segmented Filter Tabs**: `Upcoming` (default) | `Past & Cancelled` | `All Bookings`.
  3. **Bookings Table / Mobile Card Stack**:
     - Desktop: Clean Bootstrap table showing Court & Venue, Sport badge, Date, Time Window, Price (`tabular-nums`), Status Badge (`confirmed` green / `cancelled` red), and Action column.
     - Mobile (`< 768px`): Stacks cleanly into scannable booking cards.
- **Actions & Rules**:
  - **Cancel Button**: Shown only on `confirmed` bookings whose date/time is still in the future. Clicking opens the Confirmation Modal (*"Cancel your 18:00–19:00 slot at Smash Arena?"*). On confirm, calls `PATCH /api/bookings/:id/cancel`, shows toast, and updates row status + counts without full reload.

### Page 7: Owner Dashboard (`/owner` — `views/owner-dashboard.html` · `OwnerCtrl`)
- **Access**: `owner` role only. Runs `AuthService.refreshMe()` on entry so approval status is always fresh.
- **Layout**:
  1. **Pending Approval Banner** (shown whenever `user.status === 'pending'`): Prominent amber alert explaining the account is under admin review and `Add Court` / `Edit Court` controls are locked until approval.
  2. **Header & Action Bar**: Owner Studio title + `+ Add New Court` button (disabled with tooltip if `pending`).
  3. **Summary Strip**: 3 compact cards (`My Courts`, `Active Listings`, `Total Bookings`).
  4. **My Courts Section**:
     - Table/Card view listing Court Name, Venue & City, Sport pill, Price/hr, Operating Hours + Duration, Active Status (`Active` / `Disabled by Admin` badge), and Actions (`Edit` button if active owner, `Delete` button with confirmation modal).
  5. **Bookings on My Courts Section**:
     - Date Filter bar (`Filter by Date` picker + `Show All` reset).
     - Table listing Date, Time Slot, Court Name, Player Name & Phone, Price, and Booking Status (`confirmed` / `cancelled`).
- **Empty States**: Friendly prompt to add the first court (when active) or clear explanation if no player has booked yet.

### Page 8: Add / Edit Court Form (`/owner/courts/new` & `/owner/courts/:id/edit` — `views/court-form.html` · `CourtFormCtrl`)
- **Access**: `owner` role only (additionally shows friendly block/redirect back to `/owner` if owner is still `pending`).
- **Layout**: Centered structured multi-section card (`max-width: 760px`) with `← Back to Owner Dashboard` link and dynamic heading (*"Add New Court"* vs *"Edit Court"*).
- **Form Sections**:
  1. **Court Details**: Court Name (`"Court 1"`), Sport Dropdown (8 enum sports), Description textarea.
  2. **Venue & Location**: Venue Name (`"Smash Arena"`), City, Full Street Address, Image URL (with live thumbnail preview!).
  3. **Amenities Picker**: Interactive toggleable chip checkboxes for common amenities (`Parking`, `Floodlights`, `Drinking Water`, `Changing Room`, `Washrooms`, `Equipment Rental`, `First Aid`) plus optional custom comma input.
  4. **Pricing & Schedule**: Price per Hour (`₹`), Opening Time (`HH:mm`), Closing Time (`HH:mm`), Slot Duration selector (`30`, `60`, `90`, `120` min).
  5. **Live Slot Preview Strip**: Dynamically displays *"Generates N slots per day (e.g., 06:00–07:00 ...)"* or an inline warning if `closeTime <= openTime` or window is shorter than `slotDuration`—preventing invalid submissions before hitting the API.
- **Behavior**: Pre-fills existing court values when editing (`:id`), disables submit with spinner while saving, shows toast, and returns to `/owner`.

### Page 9: Admin Dashboard (`/admin` — `views/admin-dashboard.html` · `AdminCtrl`)
- **Access**: `admin` role only.
- **Layout**:
  1. **KPI Overview Grid (5 Cards from `GET /api/admin/stats`)**:
     - `Total Players`, `Total Owners`, `Pending Approvals` (amber highlight badge if `> 0`), `Total Courts`, `Confirmed Bookings`.
  2. **Tab Switcher**: `User Management` (default — or auto-focused on pending owners) | `Court Moderation`.
  3. **Tab 1 — Users Table**:
     - Filter Controls: Role dropdown (`All`, `player`, `owner`) + Status dropdown (`All`, `active`, `pending`, `blocked`).
     - Columns: Name, Email, Phone, Role badge, Status badge, Actions:
       - `Approve` button (Emerald, shown only when `role === 'owner' && status === 'pending'`) → instant `PATCH /approve`.
       - `Block` / `Unblock` toggle button (opens Confirmation Modal before applying `PATCH /block`, noting unblocked owners return to `pending` status).
  4. **Tab 2 — All Courts Moderation Table**:
     - Displays Court Name, Venue & City, Sport, Owner Name & Email, Price/hr, Status (`Active` / `Disabled`), and `Enable` / `Disable` toggle button (`PATCH /toggle`).

### Page 10: User Profile (`/profile` — `views/profile.html` · `ProfileCtrl`)
- **Access**: Any logged-in user (`player`, `owner`, `admin`).
- **Layout**: Clean two-part card (`max-width: 600px`):
  - **Account Summary Header**: Avatar initials circle, Name, Role badge, Account Status badge (`active` / `pending`), and Email (read-only).
  - **Editable Details Form**: Name input (required) and Phone input (`Save Changes` button with spinner, calling `PUT /api/profile` and updating `AuthService` stored user so navbar reflects name edits immediately).

### Page 11: 404 Not Found (`views/404.html`)
- **Access**: Any unmatched client route.
- **Layout**: Clean centered illustration/icon (`bi-signpost-split`), clear message (*"Oops! This court doesn't exist."*), and primary buttons (`Go Home` + `Browse Courts`).

---

## 6. Responsive Breakpoint Plan

Every page is validated across three target viewport widths:
- **Mobile (`375px`)**: Collapsible navbar drawer, single-column court cards, 2-column compact slot grid, stacked booking/court cards or horizontally scrollable tables, full-width buttons (`min-height: 44px` tap targets).
- **Tablet (`768px`)**: 2-column court grid, horizontal filter wrap, 3-column slot grid, responsive dashboard KPI rows.
- **Desktop (`1280px+`)**: Max-width `1200px` centered container, 3-column court cards, sticky right-side booking panel on `/courts/:id`, side-by-side table controls.

---

## 7. Frontend Verification Checklist (Before Demo)

- [ ] Role guards block guests and wrong-role users cleanly (`/player`, `/owner`, `/admin`, `/profile`).
- [ ] Refreshing any page keeps login state intact and syncs live status via `/api/auth/me` (pending owner becomes approved immediately on refresh).
- [ ] Double-booking `409` error shows a clear toast and live-refreshes the slot grid on `/courts/:id`.
- [ ] Image fallback handles missing or broken court image URLs gracefully without broken icons.
- [ ] All destructive actions (`Cancel`, `Delete`, `Block`) use the custom Bootstrap Confirmation Modal.
- [ ] Zero console errors, clean mobile (`375px`) layout, and smooth transitions across all 11 views.
