# Canteen Management System (CMS) — Complete Technical Project Guide & Interview Preparation

> **Audience**: Final-year BTech student preparing for fresher **Software Development (MERN / Full-Stack)** and **QA / Testing** interviews.  
> **Source basis**: Verified directly against the existing repository source code. No secrets, API keys, or passwords are included.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Complete Feature List](#2-complete-feature-list)
3. [Technology Stack](#3-technology-stack)
4. [System Architecture](#4-system-architecture)
5. [Folder and File Structure](#5-folder-and-file-structure)
6. [Pages and Components](#6-pages-and-components)
7. [Modules and Functions](#7-modules-and-functions)
8. [API Documentation](#8-api-documentation)
9. [Database](#9-database)
10. [Authentication and Security](#10-authentication-and-security)
11. [End-to-End Feature Workflows](#11-end-to-end-feature-workflows)
12. [Testing and Error Handling](#12-testing-and-error-handling)
13. [Challenges and Improvements](#13-challenges-and-improvements)
14. [Interview Preparation](#14-interview-preparation)

---

## 1. Project Overview

### Problem Statement
Traditional college canteens rely on manual paper tokens, cash queues, verbal order communication, and static printed menus. This leads to:
- Long waiting lines during lunch breaks and peak hours.
- Pricing or availability confusion (students order items that are sold out).
- Lost or mismatched order tokens and no reliable order status tracking.
- No digital bills, no structured student feedback, and no sales/operations analytics for canteen administrators.

### Objectives
- Digitize the end-to-end canteen food ordering lifecycle (browse → cart → checkout → online payment → kitchen queue → pickup → PDF bill).
- Synchronize order, payment, refund, menu availability, feedback, and announcement updates in **real time** across roles.
- Enforce **strict role-based access control (RBAC)** and **server-authoritative pricing, payments, and state transitions**.
- Provide actionable **MongoDB-aggregated analytics** and **CSV reports** for canteen administrators.

### Proposed Solution
A full-stack **MERN** web application with three role-specific portals:
1. **Student Portal** — Mobile-friendly menu browsing, persistent per-account cart, Razorpay Test Mode checkout (or dev mock payment), live order tracking with pickup tokens, PDF bill downloads, five-category feedback, and announcements feed.
2. **Staff Portal** — Real-time kitchen order queue (`Placed → Preparing → Prepared → Completed`), order cancellation, live menu availability toggling, unread feedback inbox, and announcement publishing.
3. **Admin Portal** — Full menu CRUD with Cloudinary image uploads, user/staff management (including account activation/deactivation and staff password reset), full order management with refunds, feedback archive, announcement CRUD/publish controls, and analytics/CSV reports.

### Target Users
- **Students**: College students ordering food on mobile or desktop.
- **Canteen Staff**: Kitchen and counter operators preparing food and calling pickup tokens.
- **Administrators**: Canteen managers monitoring menus, staff accounts, orders, payments, refunds, feedback, and sales analytics.

### Real-World Applications
- College and university cafeterias.
- Corporate office food courts and pantries.
- Hospital canteens and hostel mess pre-ordering systems.
- Quick-service restaurants (QSR) using token-based counter pickup.

---

## 2. Complete Feature List

### Role & Permission Matrix

| Feature | Student | Staff | Admin |
|---|:---:|:---:|:---:|
| Register account (`POST /api/auth/register`) | Self | No | No |
| Login & Logout | Yes | Yes | Yes |
| Change password (mandatory if `mustChangePassword`) | Yes | Yes | Yes |
| Browse menu, search, filter, sort | Yes | Yes | Yes |
| Toggle menu availability (`isAvailable`) | No | Yes | Yes |
| Create / Edit / Soft-delete menu items + image upload | No | No | Yes |
| View all users, create Staff/Admin, activate/deactivate | No | No | Yes |
| Reset Staff password (revokes active sessions) | No | No | Yes |
| Cart, Checkout, Online Payment (Razorpay / Mock) | Yes | No | No |
| View own orders & download own completed PDF bill | Yes | No | No |
| View kitchen queue, update order status, cancel order | No | Yes | Yes |
| View all orders & download any completed PDF bill | No | No | Yes |
| Submit 5-category canteen feedback | Yes | No | No |
| View unread feedback inbox & mark as read | No | Yes | Yes |
| View read feedback archive & historical stats | No | Stats only | Yes |
| View published, unexpired announcements | Yes | Yes | Yes |
| Create announcement (+ optional image) | No | Auto-published | Publish or Draft |
| Edit, publish/unpublish, soft-delete announcements | No | No | Yes |
| View Analytics Dashboard & export CSV reports | No | No | Yes |

### Internal Working Summary of Key Implemented Features
- **Authentication & Session Invalidation**: JWT signed with `{ id, tokenVersion }`. Changing password, resetting a staff password, or deactivating an account increments `tokenVersion` in MongoDB, immediately invalidating old tokens without needing a Redis blacklist.
- **Per-Student Cart**: Stored in `localStorage` under `canteen_cart_<studentId>` so two students using the same browser never see each other's carts. Prices in `localStorage` are **never trusted**; the backend recalculates totals in **integer paise** before creating orders.
- **Atomic Daily Tokens**: A MongoDB `Counter` collection uses `findOneAndUpdate({ key }, { $inc: { seq: 1 } }, { upsert: true })` with `Asia/Kolkata` business dates so pickup tokens (`#001`, `#002`, ...) reset daily and never collide even under concurrent checkouts.
- **Payment Abstraction**: `paymentService.js` switches between `mockPaymentProvider.js` (dev only; blocked when `NODE_ENV=production`) and `razorpayPaymentProvider.js` (Test Mode) via `PAYMENT_PROVIDER`.
- **Dual-Path Payment Confirmation**: Both frontend verification (`POST /api/payments/verify`) and Razorpay webhooks (`POST /api/payments/webhook`) call the same idempotent `finalizeCapturedPaymentAndOrder()` function.
- **Cloud Image Storage**: Multer keeps uploaded files in memory (max 5 MB), verifies magic bytes (JPEG/PNG/WebP), and streams directly to Cloudinary via `upload_stream`. Legacy local placeholder SVGs remain backward-compatible.
- **PDF Bill Generation**: Generated dynamically on request via `PDFKit` from immutable order/payment snapshots stored at purchase time—menu price changes later never alter historical bills.
- **Real-Time Synchronization**: Single authenticated Socket.IO connection per logged-in user; server assigns rooms (`user:<id>`, `role:staff`, `role:admin`, `authenticated:menu`) strictly from the verified database user.

---

## 3. Technology Stack

### Backend Dependencies (`backend/package.json`)

| Package | Version | What It Does | Why Used Here | Where Used | Alternatives |
|---|---|---|---|---|---|
| `express` | `^5.3.0` | HTTP web framework | Defines REST routes, middleware, error handling | `backend/server.js`, `routes/*` | Fastify, Koa, NestJS |
| `mongoose` | `^9.13.6` | MongoDB ODM | Schema validation, indexes, transactions, aggregations | `backend/models/*`, `services/*` | Native `mongodb` driver, Prisma |
| `socket.io` | `^4.8.4` | Real-time WebSocket server | Instant order, payment, menu, feedback, announcement sync | `backend/sockets/*` | Native `ws`, Pusher, SSE |
| `jsonwebtoken` | `^9.0.3` | JWT sign & verify | Stateless auth with `tokenVersion` revocation | `utils/generateToken.js`, `authMiddleware.js`, `socketAuth.js` | Express sessions + Redis |
| `bcryptjs` | `^3.0.3` | Password hashing | Pure-JS salted bcrypt hashing (10 salt rounds) | `models/User.js` | `argon2`, native `bcrypt` |
| `express-validator` | `^7.3.2` | Request validation | Validates bodies, params, queries before controllers run | `validators/*`, `routes/*` | Joi, Zod, Yup |
| `express-rate-limit` | `^8.7.6` | Rate limiting middleware | Mitigates brute-force login, feedback spam, payment abuse | `routes/authRoutes.js`, `feedbackRoutes.js`, `paymentRoutes.js` | Redis rate limiter |
| `helmet` | `^9.0.0` | HTTP security headers | Sets safe defaults (`X-Content-Type-Options`, etc.) | `backend/server.js` | Manual header middleware |
| `compression` | `^1.8.2` | gzip/deflate compression | Shrinks JSON API responses | `backend/server.js` | Reverse-proxy (Nginx/CDN) |
| `cors` | `^2.8.6` | Cross-Origin Resource Sharing | Allows Vercel frontend origin(s) via `CLIENT_URL` | `backend/server.js` | Manual CORS headers |
| `dotenv` | `^18.0.10` | Loads `.env` variables | Keeps secrets out of source code | `backend/server.js`, seed/migration scripts | Native Node `--env-file` |
| `multer` | `^2.5.0` | `multipart/form-data` parser | Parses image uploads into memory buffer (5 MB cap) | `middleware/uploadMiddleware.js` | Busboy, Formidable |
| `cloudinary` | `^2.12.0` | Cloud image storage SDK | Stores/optimizes/deletes menu & announcement images | `config/cloudinary.js`, `imageStorageService.js` | AWS S3, Firebase Storage |
| `razorpay` | `^2.9.8` | Razorpay Node SDK | Creates orders, fetches payments, issues refunds | `config/razorpay.js`, `razorpayPaymentProvider.js` | Stripe, PhonePe, Cashfree |
| `pdfkit` | `^0.21.0` | Server-side PDF generator | Builds downloadable A4 order bills from snapshots | `services/invoiceService.js` | Puppeteer, PDFMake |
| `nodemon` *(dev)* | `^3.1.14` | Auto-restart on file change | Faster local development | `npm run dev` | `node --watch` |

### Frontend Dependencies (`frontend/package.json`)

| Package | Version | What It Does | Why Used Here | Where Used | Alternatives |
|---|---|---|---|---|---|
| `react` / `react-dom` | `^19.3.1` | UI library | Component-based SPA with hooks & Suspense lazy loading | `frontend/src/*` | Vue, Svelte, Angular |
| `vite` | `^8.4.3` | Build tool & dev server | Fast HMR and optimized Rollup/Rolldown code-splitting | `vite.config.js`, `npm run build` | Webpack, Parcel |
| `tailwindcss` / `@tailwindcss/vite` | `^4.3.5` | Utility-first CSS | Consistent `#D32F2F` design system, responsive layout | `src/index.css`, all JSX | CSS Modules, MUI, Chakra |
| `react-router-dom` | `^7.18.8` | Client-side routing | Nested routes, role guards, `Outlet` layout sharing | `src/App.jsx`, `ProtectedRoute.jsx` | TanStack Router |
| `axios` | `^1.22.0` | HTTP client | Interceptors auto-attach JWT & handle `FormData` | `src/services/api.js` | native `fetch`, TanStack Query |
| `socket.io-client` | `^4.8.4` | WebSocket client | Real-time order/menu/feedback/announcement listeners | `src/context/SocketContext.jsx` | native `WebSocket` |
| `recharts` | `^3.11.3` | Charting library | Responsive React charts (lazy-loaded on Admin pages) | `components/analytics/AnalyticsCharts.jsx` | Chart.js, ECharts |
| `lucide-react` | `^1.94.0` | Icon library | Clean consistent SVG icons | Sidebar, cards, buttons, modals | Heroicons, React Icons |
| `react-hot-toast` | `^2.6.1` | Toast notifications | Non-blocking success/error/status alerts | `App.jsx`, forms, Socket handlers | Sonner, React Toastify |

### Runtime & Deployment Platforms
- **Node.js**: `>=20.0.0` (ES Modules via `"type": "module"`). Verified locally on `v22.19.0`.
- **Database**: MongoDB Atlas (replica set required for multi-document ACID transactions).
- **Backend Hosting**: Render (`npm install` → `npm start`, listens on `0.0.0.0:${PORT}`).
- **Frontend Hosting**: Vercel (`npm run build` → `dist/`, SPA rewrites in `frontend/vercel.json`).

---

## 4. System Architecture

### Layer Overview
- **Presentation Layer (Frontend — Vercel)**: React 19 SPA with lazy-loaded route chunks. Three React Contexts manage global state: `AuthContext` (JWT session & user), `SocketContext` (single WebSocket connection), and `CartContext` (per-student `localStorage` cart). All HTTP requests go through `src/services/api.js` which uses `API_BASE_URL` from `src/config/env.js`.
- **Application Layer (Backend — Render)**: Express 5 REST API wrapped in an HTTP server shared with Socket.IO. Layered MVC + Service architecture: **Routes** (auth/validation/rate-limit) → **Controllers** (HTTP I/O) → **Services** (business logic, transactions, external APIs) → **Models** (Mongoose schemas/indexes).
- **Data Layer (MongoDB Atlas)**: 8 collections storing users, menu items, orders, payments, daily counters, webhook events, feedback, and announcements.
- **External Services**:
  - **Razorpay**: Hosted Standard Checkout (Test Mode), Orders API, Payments Fetch API, Refunds API, Webhooks.
  - **Cloudinary**: Permanent HTTPS image hosting for menu items and announcements.

### Architecture & Data Flow Diagram

```mermaid
flowchart LR
    subgraph Client["Frontend (React + Vite on Vercel)"]
        UI["Pages & Components<br/>(Student / Staff / Admin)"]
        Ctx["Context API<br/>(Auth / Cart / Socket)"]
        API["Axios Instance<br/>(src/services/api.js)"]
    end

    subgraph Server["Backend (Node.js + Express + Socket.IO on Render)"]
        MW["Security & Middleware<br/>(helmet, cors, compression,<br/>rateLimit, protect, authorize)"]
        Routes["REST Routes & Validators"]
        Ctrl["Controllers"]
        Svc["Services<br/>(order, payment, webhook,<br/>token, invoice, analytics,<br/>imageStorage, feedback, announcement)"]
        WS["Socket.IO Server<br/>(socketAuth + role/user rooms)"]
    end

    subgraph Data["Persistence & External Services"]
        DB[("MongoDB Atlas<br/>canteen_db")]
        RZP["Razorpay API<br/>& Webhooks"]
        CLD["Cloudinary CDN<br/>(menu & announcements)"]
    end

    UI <--> Ctx
    UI --> API
    API -- "HTTPS + Bearer JWT" --> MW
    MW --> Routes --> Ctrl --> Svc
    Svc <--> DB
    Svc <--> RZP
    RZP -- "POST /api/payments/webhook<br/>(raw body + HMAC signature)" --> Server
    Svc <--> CLD
    Svc --> WS
    WS -- "WebSocket + JWT auth" --> Ctx
```

### Important Middleware Ordering (`backend/server.js`)
1. `trust proxy` (enabled in production so Render proxy headers work with rate limiting).
2. `helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })` & `compression()`.
3. `cors({ origin: allowedOrigins })` parsed from `CLIENT_URL` (single or comma-separated).
4. **`POST /api/payments/webhook`** registered with `express.raw({ type: 'application/json', limit: '1mb' })` **BEFORE** `express.json()` so HMAC-SHA256 verifies the exact unparsed bytes sent by Razorpay.
5. `express.json({ limit: '1mb' })`.
6. `/uploads` static directory (backward compatibility for legacy local SVG placeholders).
7. Feature routes (`/api/auth`, `/api/menu`, `/api/users`, `/api/dashboard`, `/api/orders`, `/api/payments`, `/api/invoices`, `/api/feedback`, `/api/announcements`, `/api/analytics`).
8. `/api/health`, API 404 handler, and centralized error handler.

---

## 5. Folder and File Structure

```text
Canteen Management System/
├── .gitignore                        # Excludes .env, node_modules, dist, logs, runtime uploads
├── README.md                         # Setup, env vars, webhook & deployment instructions
├── PROJECT_INFO.md                   # This technical interview preparation guide
├── package.json                      # Root workspace file (actual apps live in backend/ & frontend/)
│
├── backend/
│   ├── .env.example                  # Template of required backend env var names (no secrets)
│   ├── package.json                  # Backend dependencies, engines >=20, start/seed/migrate scripts
│   ├── server.js                     # Express + HTTP + Socket.IO entrypoint
│   ├── config/
│   │   ├── db.js                     # Mongoose Atlas connection helper
│   │   ├── razorpay.js               # Lazy Razorpay SDK initializer (Test Mode guard)
│   │   └── cloudinary.js             # Lazy Cloudinary v2 initializer (secure: true)
│   ├── models/
│   │   ├── User.js                   # Student/Staff/Admin accounts, bcrypt hook, tokenVersion
│   │   ├── MenuItem.js               # Food catalog with soft delete & imagePublicId
│   │   ├── Order.js                  # Order snapshots, paise + rupee amounts, statusHistory
│   │   ├── Payment.js                # Provider-agnostic payments, refunds, excessPayments[]
│   │   ├── Counter.js                # Atomic daily sequences (orderNumber & tokenNumber)
│   │   ├── WebhookEvent.js           # Durable Razorpay webhook deduplication log
│   │   ├── Feedback.js               # 5-category integer ratings + soft-archive isRead
│   │   └── Announcement.js           # Priority notices, optional imagePublicId, expiry date
│   ├── validators/
│   │   ├── menuValidator.js          # express-validator rules for menu CRUD & queries
│   │   ├── userValidator.js          # Rules for admin user creation, status & reset-password
│   │   ├── orderValidator.js         # Rules for cart validation, orders, status, cancellation
│   │   ├── feedbackValidator.js      # Rules for 1–5 integer ratings & suggestion length
│   │   └── announcementValidator.js  # Rules for announcements & publish toggle
│   ├── middleware/
│   │   ├── authMiddleware.js         # protect (JWT + active + tokenVersion + mustChangePassword) & authorize(...roles)
│   │   └── uploadMiddleware.js       # Multer memoryStorage, 5 MB limit, MIME filter
│   ├── services/
│   │   ├── tokenService.js           # Asia/Kolkata date helper, generateOrderNumber, allocateDailyToken
│   │   ├── orderService.js           # validateCartItems, createPendingOrder, transitionOrderStatus, cancelOrderWithRefund, getOrderStats
│   │   ├── paymentService.js         # Provider switching, create/verify/reconcile/finalize/refund orchestration
│   │   ├── payments/
│   │   │   ├── mockPaymentProvider.js      # Dev-only mock payment & refund simulator
│   │   │   └── razorpayPaymentProvider.js  # Razorpay SDK wrapper + timing-safe HMAC verification
│   │   ├── webhookService.js         # Idempotent Razorpay webhook event processor
│   │   ├── invoiceService.js         # PDFKit A4 bill generator from saved snapshots
│   │   ├── imageStorageService.js    # Magic-byte validation + Cloudinary upload_stream + safe cleanup
│   │   ├── feedbackService.js        # MongoDB aggregation for rating averages & distribution
│   │   ├── announcementService.js    # Unexpired visibility filter, priority sorting & stats
│   │   ├── analyticsService.js       # Sales, orders, products, categories, peak hours, users aggregations
│   │   └── reportService.js          # CSV builder with formula-injection protection
│   ├── controllers/
│   │   ├── authController.js         # register, login, getMe, changePassword
│   │   ├── menuController.js         # CRUD + availability + Socket.IO emits
│   │   ├── userController.js         # Admin user listing, stats, create, status, staff password reset
│   │   ├── dashboardController.js    # Role-specific aggregated dashboard payloads
│   │   ├── orderController.js        # Cart validation, create, my-orders, queue, status, cancel
│   │   ├── paymentController.js      # config, create, verify, reconcile, mock endpoints, history
│   │   ├── webhookController.js      # Raw-body signature check + webhookService handoff
│   │   ├── invoiceController.js      # Authorized PDF bill download
│   │   ├── feedbackController.js     # submit, list, stats, mark-as-read
│   │   ├── announcementController.js # role-filtered list, stats, create, update, publish, delete
│   │   └── analyticsController.js    # Admin analytics endpoints + CSV report download
│   ├── routes/                       # Express routers binding validators, middleware & controllers
│   ├── sockets/
│   │   ├── socketServer.js           # Socket.IO server setup, multi-origin CORS, room joining
│   │   ├── socketAuth.js             # JWT + active + tokenVersion + mustChangePassword socket guard
│   │   └── socketEvents.js           # Typed emitter helpers scoped to authorized rooms
│   ├── seeds/
│   │   ├── adminSeed.js              # Seeds initial admin from env vars (idempotent)
│   │   └── menuSeed.js               # Dev-only seed for 18 menu items + SVG placeholders
│   ├── scripts/
│   │   └── migrateImagesToCloudinary.js # Optional dry-run/execute migration for legacy local images
│   ├── uploads/menu/placeholders/    # Bundled SVG placeholders (snacks, main-course, beverages, desserts)
│   └── utils/
│       ├── generateToken.js          # Signs JWT with { id, tokenVersion }
│       ├── escapeRegex.js            # Escapes regex metacharacters to prevent ReDoS/injection
│       ├── testCloudinary.js         # Standalone manual diagnostic script
│       └── testRazorpay.js           # Standalone manual diagnostic script
│
└── frontend/
    ├── .env.example                  # VITE_API_URL, VITE_SOCKET_URL, VITE_ASSET_URL
    ├── vercel.json                   # SPA rewrite rule: /(.*) -> /index.html
    ├── vite.config.js                # React + Tailwind v4 Vite plugins, dev port 5173
    ├── package.json                  # Frontend dependencies, engines >=20, dev/build/lint
    └── src/
        ├── main.jsx                  # React root mount
        ├── index.css                 # Tailwind v4 @theme tokens & base styles
        ├── App.jsx                   # BrowserRouter, Providers, React.lazy routes & Suspense
        ├── config/env.js             # Centralized URL resolver (blocks localhost in prod builds)
        ├── context/
        │   ├── AuthContext.jsx       # user, loading, login, register, changePassword, logout
        │   ├── CartContext.jsx       # Per-student localStorage cart, quantity & subtotal helpers
        │   └── SocketContext.jsx     # Single authenticated Socket.IO client + reconnectTick
        ├── layouts/
        │   ├── AuthLayout.jsx        # Centered card layout for Login / Register / Change Password
        │   └── DashboardLayout.jsx   # Shared sidebar, mobile drawer, top bar, cart badge, profile menu
        ├── components/
        │   ├── ProtectedRoute.jsx    # Enforces auth, mustChangePassword redirect & allowedRoles
        │   ├── common/               # 18 reusable UI primitives (Button, Input, Modal, DataTable, ImageUpload, etc.)
        │   ├── menu/                 # MenuCard, MenuFormModal
        │   ├── users/                # AddUserModal, ResetPasswordModal
        │   ├── cart/                 # QuantitySelector, CartItem, CartSummary
        │   ├── orders/               # TokenBadge, OrderStatusBadge, PaymentStatusBadge, RefundStatusBadge, OrderProgressTracker, OrderActionButtons, CancellationDialog, OrderDetailsModal
        │   ├── feedback/             # StarRating, FeedbackCard
        │   ├── announcements/        # PriorityBadge, AnnouncementCard, AnnouncementFormModal, AnnouncementDetailsModal
        │   └── analytics/            # DateRangeFilter, AnalyticsCharts (8 Recharts components)
        ├── pages/
        │   ├── auth/                 # Login, Register, ChangePassword
        │   ├── student/              # StudentDashboard, StudentMenu, Cart, Checkout, Payment, MyOrders, Feedback, Announcements
        │   ├── staff/                # StaffDashboard, Orders, Announcements
        │   ├── admin/                # AdminDashboard, MenuManagement, UserManagement, OrderManagement, AnnouncementManagement, Analytics
        │   └── shared/               # MenuAvailability, FeedbackManagement, ComingSoon (legacy unused placeholder)
        ├── services/                 # api.js + 9 domain API service modules
        └── utils/
            ├── formatters.js         # INR currency, IST date/time, token padding, Cloudinary f_auto/q_auto URL helper
            └── loadRazorpay.js       # Idempotent loader for checkout.razorpay.com/v1/checkout.js
```

---

## 6. Pages and Components

All route pages in `frontend/src/App.jsx` are **lazy-loaded** using `React.lazy()` + `<Suspense fallback={<PageFallback />}>`, reducing the initial JS bundle from `1,052.60 kB` to `398.63 kB` (with `AnalyticsCharts` split into its own `481.76 kB` chunk).

| Route | Role | Page File | Key Components & State | Backend APIs Used |
|---|---|---|---|---|
| `/login` | Public | `pages/auth/Login.jsx` | `AuthLayout`, role select, show/hide password | `POST /api/auth/login` |
| `/register` | Public | `pages/auth/Register.jsx` | `AuthLayout`, student-only registration form | `POST /api/auth/register` |
| `/change-password` | Any Auth | `pages/auth/ChangePassword.jsx` | `AuthLayout`, warning banner if `mustChangePassword` | `PATCH /api/auth/change-password` |
| `/student/dashboard` | Student | `pages/student/StudentDashboard.jsx` | `StatCard`, `MenuCard`, `TokenBadge`, `PriorityBadge` | `GET /api/dashboard/student` |
| `/student/menu` | Student | `pages/student/StudentMenu.jsx` | `SearchBar`, category pills, `MenuCard` with inline qty | `GET /api/menu` + Socket `menu:*` |
| `/student/cart` | Student | `pages/student/Cart.jsx` | `CartItem`, `CartSummary`, price-change acknowledgment | `POST /api/orders/validate-cart` |
| `/student/checkout` | Student | `pages/student/Checkout.jsx` | `Textarea` (500 chars), client `idempotencyKey` | `POST /api/orders/validate-cart`, `POST /api/orders`, `POST /api/payments/create` |
| `/student/payment` | Student | `pages/student/Payment.jsx` | Razorpay Checkout OR Mock UI, `Check Payment Status` | `GET /api/payments/config`, `POST /api/payments/create`, `/verify`, `/reconcile`, `/mock/*` |
| `/student/orders` | Student | `pages/student/MyOrders.jsx` | `OrderProgressTracker`, `OrderDetailsModal`, Bill button | `GET /api/orders/my-orders`, `GET /api/invoices/:orderId` |
| `/student/feedback` | Student | `pages/student/Feedback.jsx` | `StarRating` (5 categories), `Textarea` (1000 chars) | `POST /api/feedback` |
| `/student/announcements` | Student | `pages/student/Announcements.jsx` | Priority pills, `AnnouncementCard`, `AnnouncementDetailsModal` | `GET /api/announcements` |
| `/staff/dashboard` | Staff | `pages/staff/StaffDashboard.jsx` | `StatCard` (orders/menu/feedback), queue preview | `GET /api/dashboard/staff` |
| `/staff/orders` | Staff | `pages/staff/Orders.jsx` | `OrderActionButtons`, `ConfirmationDialog`, `CancellationDialog` | `GET /api/orders`, `/stats`, `PATCH /:id/status`, `/:id/cancel` |
| `/staff/menu-availability` | Staff | `pages/shared/MenuAvailability.jsx` | `AvailabilityToggle`, search & category filters | `GET /api/menu`, `/stats`, `PATCH /api/menu/:id/availability` |
| `/staff/feedback` | Staff | `pages/shared/FeedbackManagement.jsx` | `FeedbackCard` (unread only for Staff) | `GET /api/feedback`, `/stats`, `PATCH /:id/read` |
| `/staff/announcements` | Staff | `pages/staff/Announcements.jsx` | `AnnouncementFormModal` (auto-publish), `AnnouncementCard` | `GET /api/announcements`, `POST /api/announcements` |
| `/admin/dashboard` | Admin | `pages/admin/AdminDashboard.jsx` | KPI cards, `RevenueTrendChart`, `BestSellingItemsChart` | `GET /api/dashboard/admin` |
| `/admin/orders` | Admin | `pages/admin/OrderManagement.jsx` | `DataTable`, date range, status/payment filters, Bill button | `GET /api/orders`, `/stats`, `PATCH /:id/status`, `/:id/cancel`, `GET /api/invoices/:orderId` |
| `/admin/menu` | Admin | `pages/admin/MenuManagement.jsx` | `DataTable`, `Pagination`, `MenuFormModal`, soft-delete dialog | `GET/POST/PUT/DELETE /api/menu` |
| `/admin/menu-availability` | Admin | `pages/shared/MenuAvailability.jsx` | Shared with Staff | `GET /api/menu`, `/stats`, `PATCH /api/menu/:id/availability` |
| `/admin/users` | Admin | `pages/admin/UserManagement.jsx` | `DataTable`, `AddUserModal`, `ResetPasswordModal` | `GET/POST /api/users`, `/stats`, `PATCH /:id/status`, `/:id/reset-password` |
| `/admin/feedback` | Admin | `pages/shared/FeedbackManagement.jsx` | Same component + Unread/Read/All selector | `GET /api/feedback`, `/stats`, `PATCH /:id/read` |
| `/admin/announcements` | Admin | `pages/admin/AnnouncementManagement.jsx` | `AnnouncementFormModal` (draft toggle, image remove) | `GET/POST/PUT/PATCH/DELETE /api/announcements` |
| `/admin/analytics` | Admin | `pages/admin/Analytics.jsx` | `DateRangeFilter`, 8 charts, product table, CSV export | `GET /api/analytics/*`, `/reports/export` |

---

## 7. Modules and Functions

### Backend Core Logic

#### `backend/middleware/authMiddleware.js`
- **`protect(req, res, next)`**: Reads `Bearer <token>`, verifies JWT signature with `JWT_SECRET`, loads `User` from DB, checks `user.isActive`, compares `decoded.tokenVersion === user.tokenVersion` (defaults to `0` for legacy records), and blocks routes other than `/api/auth/me` and `/api/auth/change-password` if `user.mustChangePassword === true`.
- **`authorize(...roles)`**: Returns `403` if `req.user.role` is not in `roles`.

#### `backend/services/tokenService.js`
- **`getKolkataDateString(date)`**: Formats business date as `YYYYMMDD` in `Asia/Kolkata` timezone using `Intl.DateTimeFormat('en-CA', ...)`.
- **`generateOrderNumber(session)`**: Atomically increments `Counter` key `order-number:<YYYYMMDD>` → returns `CAN-20261227-0001`.
- **`allocateDailyToken(session)`**: Atomically increments `Counter` key `order-token:<YYYYMMDD>` → returns `{ tokenNumber, tokenDate }`. Called **only** after payment capture.

#### `backend/services/paymentService.js`
- **`getActivePaymentConfig()`**: Returns public provider info (`provider`, `environment`, `currency`, and public `keyId` for Razorpay—never the secret).
- **`createPaymentForOrder({ orderId, studentId, student })`**: Verifies ownership and `pending_payment` status, reuses an existing pending payment with matching provider and amount (preventing duplicate Razorpay orders), otherwise calls the provider's `createPaymentOrder()`.
- **`finalizeCapturedPaymentAndOrder({ orderId, paymentId, studentId, providerPaymentId, amountPaise, currency, paidAt, confirmationReason })`**: The **single authoritative confirmation path** shared by frontend verification, reconciliation, mock confirm, and webhooks. Runs inside a MongoDB transaction (`session.withTransaction`):
  - If order already confirmed with a different `providerPaymentId`, appends it to `payment.excessPayments[]` and sets `needsReconciliation = true`.
  - If order was already `cancelled` (late capture), records `status: 'successful'`, `refundStatus: 'pending'`, `needsReconciliation: true`.
  - If a menu item became unavailable/deleted/repriced during payment, saves captured payment, flags `refundStatus: 'pending'`, and cancels the order so funds are never lost.
  - Otherwise marks payment `successful`/`captured`, allocates daily token, moves order to `placed`, and appends `statusHistory`.
- **`verifyRazorpayPayment(...)`**: Validates ownership, compares `razorpay_order_id` against DB `storedPayment.providerOrderId`, verifies HMAC-SHA256 signature, fetches payment from Razorpay, checks `order_id`, `amount`, `currency === 'INR'`, and `captured === true` before calling `finalizeCapturedPaymentAndOrder()`.
- **`reconcileRazorpayPaymentStatus({ orderId, studentId })`**: Calls Razorpay `orders.fetchPayments(providerOrderId)` to recover payments after closed tabs or dropped connections, including recording multiple captured payments.
- **`initiateRazorpayRefund({ paymentId, reason })`**: Reconciles existing refunds at Razorpay first (`fetchPaymentRefunds`), marks `refundStatus: 'processing'` with `refundIdempotencyKey`, calls `createRefund({ speed: 'normal' })`, and updates status via `applyRefundStatusUpdate()`.
- **`applyRefundStatusUpdate(...)`**: Rank-ordered guard (`not_required/not_requested < pending < processing/failed < processed/refunded`) so out-of-order webhooks can never downgrade a completed refund.

#### `backend/services/payments/razorpayPaymentProvider.js`
```js
export const verifyPaymentSignature = ({
  storedRazorpayOrderId,
  razorpayPaymentId,
  razorpaySignature
}) => {
  if (!storedRazorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false
  }
  const { keySecret } = getRazorpayConfig()
  const payload = `${storedRazorpayOrderId}|${razorpayPaymentId}`
  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(payload)
    .digest('hex')
  const expectedBuffer = Buffer.from(expectedSignature, 'utf8')
  const receivedBuffer = Buffer.from(String(razorpaySignature), 'utf8')
  if (expectedBuffer.length !== receivedBuffer.length) return false
  return crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
}
```
Why `crypto.timingSafeEqual`? It prevents timing side-channel attacks when comparing cryptographic signatures.

#### `backend/services/webhookService.js`
- **`processRazorpayWebhookEvent({ eventId, eventType, payload })`**:
  1. Checks `SUPPORTED_EVENTS` (`payment.captured`, `payment.failed`, `order.paid`, `refund.created`, `refund.processed`, `refund.failed`).
  2. Inserts `WebhookEvent` with unique `eventId`; duplicates return early (`duplicate` or `processing`).
  3. Ignores events whose `providerOrderId`/`providerPaymentId` isn't in our `Payment` collection (protects against shared Razorpay accounts).
  4. Prevents late `payment.failed` events from overwriting `successful` payments.
  5. Marks `WebhookEvent` as `processed` **only after** business logic succeeds; failures persist `lastError` for recovery.

#### `backend/services/orderService.js`
- **`validateCartItems(rawItems)`**: Merges duplicate IDs, enforces integer qty `1..20`, fetches authoritative `MenuItem` records, computes exact integer paise totals (`Math.round(price * 100)`), and reports `deleted`, `unavailable`, or `price_changed` issues.
- **`createPendingOrder({ studentId, items, instructions, idempotencyKey })`**: Deduplicates via `{ studentId, idempotencyKey }`, blocks unavailable items, generates `orderNumber`, saves `pending_payment` snapshot.
- **`transitionOrderStatus({ orderId, newStatus, updatedBy, reason })`**: Atomic `findOneAndUpdate({ _id, status: expectedPrev })` enforcing `placed → preparing → prepared → completed` (prevents race conditions between two staff members). Sets `completedAt` and `billNumber` on completion.
- **`cancelOrderWithRefund({ orderId, cancelledBy, reason })`**: Cancels eligible orders inside a MongoDB transaction, then calls `initiateRazorpayRefund()` **outside** the transaction for Razorpay-paid orders.
- **`getOrderStats()`**: Returns today's IST counts plus gross/refunded/net confirmed payment amounts.

#### `backend/services/imageStorageService.js`
- **`detectImageTypeFromBuffer(buffer)`**: Inspects actual magic bytes (`FF D8 FF` for JPEG, `89 50 4E 47 0D 0A 1A 0A` for PNG, `RIFF....WEBP` for WebP)—never trusts file extensions alone.
- **`uploadBufferToCloudinary(buffer, config)`**: Streams buffer directly to Cloudinary (`canteen-management/menu` or `canteen-management/announcements`) with `crop: 'limit'` and `quality: 'auto:good'`. Logs safe error metadata without secrets and returns `403` if API key lacks `create` permission.
- **`deleteImageIfUnused(...)`**: Deletes Cloudinary assets by stored `imagePublicId` (never client-supplied) only if no other document references it; also supports legacy local files.

#### `backend/services/analyticsService.js` & `reportService.js`
- **`resolveDateRange({ period, startDate, endDate })`**: Computes `Asia/Kolkata` boundaries (max 366 days) plus the previous equivalent period for KPI comparison deltas.
- **`getFinancialSummary`, `getSalesTrend`, `getOrderAnalytics`, `getProductAndCategoryAnalytics`, `getPeakHoursAnalytics`, `getUserAnalytics`, `getAnalyticsOverview`**: MongoDB aggregation pipelines using saved order snapshots and separating `provider` (`mock` vs `razorpay`).
- **`generateReportCsv(reportType, range)`**: Escapes CSV values and prefixes values starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'` to prevent spreadsheet formula injection.

#### `backend/services/invoiceService.js`
- **`generateOrderInvoicePdf(order, payment)`**: Streams an A4 PDF buffer via `PDFKit` with multi-page table overflow handling, IST timestamps, ASCII-safe `INR XX.XX` formatting, and explicit notices for Mock or Razorpay Test Mode payments.

#### Frontend Core Modules
- **`frontend/src/config/env.js`**: Resolves `API_BASE_URL`, `SOCKET_BASE_URL`, `ASSET_BASE_URL`. Throws an error in production builds (`import.meta.env.PROD`) if `VITE_API_URL` is missing or points to `localhost`/`127.0.0.1`, and normalizes `/api` so it is never missing or duplicated.
- **`frontend/src/services/api.js`**: Axios instance that auto-attaches `Authorization: Bearer <token>` and deletes `Content-Type` for `FormData` so the browser generates the multipart boundary.
- **`frontend/src/context/CartContext.jsx`**: Per-student `localStorage` cart (`canteen_cart_<studentId>`), `MAX_ITEM_QUANTITY = 20`, integer-paise subtotal math, and `syncPricesFromServer()`.
- **`frontend/src/context/SocketContext.jsx`**: Connects once when authenticated (and `!mustChangePassword`), disconnects on logout, and increments `reconnectTick` after reconnects so active pages refetch authoritative data.
- **`frontend/src/utils/loadRazorpay.js`**: Injects `https://checkout.razorpay.com/v1/checkout.js` at most once.
- **`frontend/src/utils/formatters.js`**: `formatCurrency`, `formatDate`, `formatDateTime`, `formatTokenNumber`, `formatElapsedTime`, and `resolveAssetUrl` (inserts `f_auto,q_auto` on Cloudinary URLs).

---

## 8. API Documentation

All API responses follow:
- **Success**: `{ "success": true, "message": "...", "data": { ... } }` *(Auth endpoints return `{ success, message, token, user }` directly for Phase 1 compatibility.)*
- **Failure**: `{ "success": false, "message": "..." }`

| Method | Endpoint | Auth / Role | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server & MongoDB connection health check (`200` / `503`) |
| `POST` | `/api/auth/register` | Public (rate-limited: 20/15m) | Student-only registration |
| `POST` | `/api/auth/login` | Public (rate-limited: 20/15m) | Common login (`email`, `password`, `role`) |
| `GET` | `/api/auth/me` | Any Auth | Get current user profile |
| `PATCH` | `/api/auth/change-password` | Any Auth (allowed when `mustChangePassword`) | Change password, bump `tokenVersion`, return fresh JWT |
| `GET` | `/api/menu` | Student, Staff, Admin | Search, filter (`category`, `availability`), sort, paginate active menu |
| `GET` | `/api/menu/stats` | Staff, Admin | Active/available/unavailable counts & category breakdown |
| `GET` | `/api/menu/:id` | Student, Staff, Admin | Single active menu item |
| `POST` | `/api/menu` | Admin | Create menu item (`multipart/form-data`, image required) |
| `PUT` | `/api/menu/:id` | Admin | Update menu item (optional image replacement) |
| `DELETE` | `/api/menu/:id` | Admin | Soft delete (`isActive: false`) |
| `PATCH` | `/api/menu/:id/availability` | Staff, Admin | Toggle `isAvailable` |
| `GET` | `/api/users` | Admin | List users (search, role, status, sort, paginate) |
| `GET` | `/api/users/stats` | Admin | Role & active counts |
| `GET` | `/api/users/:id` | Admin | Single user without `password`/`tokenVersion` |
| `POST` | `/api/users` | Admin | Create `staff` or `admin` with `mustChangePassword: true` |
| `PATCH` | `/api/users/:id/status` | Admin | Activate/deactivate (blocks self & last active admin) |
| `PATCH` | `/api/users/:id/reset-password` | Admin | Reset Staff password, revoke sessions |
| `GET` | `/api/dashboard/student` | Student | Active orders, history, menu preview, announcements |
| `GET` | `/api/dashboard/staff` | Staff | Today's order stats, queue preview, menu stats, unread feedback |
| `GET` | `/api/dashboard/admin` | Admin | Financial/order/user/menu/feedback stats, 7-day charts |
| `POST` | `/api/orders/validate-cart` | Student | Server-side availability & price validation |
| `POST` | `/api/orders` | Student | Create `pending_payment` order (supports `idempotencyKey`) |
| `GET` | `/api/orders/my-orders` | Student | Authenticated student's paid/cancelled orders |
| `GET` | `/api/orders/stats` | Staff, Admin | Today & overall order/payment counts |
| `GET` | `/api/orders` | Staff, Admin | Operational queue & history (excludes `pending_payment`) |
| `GET` | `/api/orders/:id` | Owner Student, Staff, Admin | Order details + populated payment & status history |
| `PATCH` | `/api/orders/:id/status` | Staff, Admin | Transition `placed → preparing → prepared → completed` |
| `PATCH` | `/api/orders/:id/cancel` | Staff, Admin | Cancel eligible order + trigger mock/Razorpay refund |
| `GET` | `/api/payments/config` | Student | Active provider & public Razorpay `keyId` |
| `POST` | `/api/payments/create` | Student (40/15m) | Create/reuse pending payment & Checkout config |
| `POST` | `/api/payments/verify` | Student (40/15m) | Verify Razorpay signature + capture + confirm order |
| `POST` | `/api/payments/reconcile` | Student (40/15m) | Fetch Razorpay order payments to recover pending order |
| `POST` | `/api/payments/mock/confirm` | Student (dev mock only) | Confirm mock payment |
| `POST` | `/api/payments/mock/fail` | Student (dev mock only) | Mark mock payment failed |
| `POST` | `/api/payments/webhook` | Razorpay HMAC signature | Raw-body idempotent webhook processor (no JWT) |
| `GET` | `/api/payments/order/:orderId` | Owner Student, Admin | Payment history for an order |
| `GET` | `/api/invoices/:orderId` | Owner Student, Admin | Download PDF bill (only `completed` orders) |
| `POST` | `/api/feedback` | Student (10/15m) | Submit 5-category rating + optional suggestions |
| `GET` | `/api/feedback` | Staff (unread), Admin (all) | Paginated feedback list |
| `GET` | `/api/feedback/stats` | Staff, Admin | Rating averages & 1–5 distribution |
| `PATCH` | `/api/feedback/:id/read` | Staff, Admin | Soft-archive feedback as read |
| `GET` | `/api/announcements` | Student/Staff (published & unexpired), Admin (all active) | Priority-sorted announcement list |
| `GET` | `/api/announcements/stats` | Admin | Active/published/draft/high-priority counts |
| `GET` | `/api/announcements/:id` | Authorized roles | Single announcement (visibility filtered) |
| `POST` | `/api/announcements` | Staff (published), Admin (publish/draft) | Create announcement (+ optional image) |
| `PUT` | `/api/announcements/:id` | Admin | Edit announcement (+ replace/remove image) |
| `PATCH` | `/api/announcements/:id/publish` | Admin | Toggle `isPublished` |
| `DELETE` | `/api/announcements/:id` | Admin | Soft delete (`isActive: false`) |
| `GET` | `/api/analytics/overview` | Admin | KPI summary + previous-period % deltas |
| `GET` | `/api/analytics/sales` | Admin | Daily gross/refund/net series |
| `GET` | `/api/analytics/orders` | Admin | Daily volume, status distribution, fulfilment times |
| `GET` | `/api/analytics/products` | Admin | Completed item snapshots, top 10 & category totals |
| `GET` | `/api/analytics/categories` | Admin | Category sales breakdown |
| `GET` | `/api/analytics/peak-hours` | Admin | Hourly IST order counts |
| `GET` | `/api/analytics/feedback` | Admin | Date-filtered feedback stats |
| `GET` | `/api/analytics/users` | Admin | Lifetime vs period user metrics & registration trend |
| `GET` | `/api/analytics/reports/export` | Admin | Download CSV (`reportType`: `sales`/`orders`/`products`/`feedback`) |

---

## 9. Database

### Collections & Key Indexes (`canteen_db`)

1. **`users`**: `name`, `email` (unique, lowercase), `password` (`select: false`, bcrypt hashed), `role` (`student|staff|admin`), `isActive`, `mustChangePassword`, `tokenVersion` (default `0`), timestamps.
2. **`menuitems`**: `name`, `description`, `price` (rupees, max 2 decimals), `category` (`Snacks|Main Course|Beverages|Desserts`), `imageUrl`, `imagePublicId`, `isAvailable`, `isActive` (soft delete), `createdBy`, `updatedBy`, timestamps. Indexes on `{ isActive, category, isAvailable }`, `{ isActive, createdAt }`, `{ isActive, price }`, `{ isActive, name }`.
3. **`orders`**: `studentId`, `orderNumber` (unique), `tokenNumber` (nullable), `tokenDate` (`YYYYMMDD`), `items[]` (immutable snapshot with `unitPrice`, `unitPricePaise`, `quantity`, `itemTotal`, `itemTotalPaise`), `subtotal`/`subtotalPaise`, `totalAmount`/`totalAmountPaise`, `instructions`, `status` (`pending_payment|placed|preparing|prepared|completed|cancelled`), `paymentId`, `idempotencyKey`, `billNumber`, `statusHistory[]`, `cancellationReason`, `cancelledBy`, `placedAt`, `completedAt`, `cancelledAt`. Unique partial index on `{ tokenDate, tokenNumber }` (only numeric) and `{ studentId, idempotencyKey }`.
4. **`payments`**: `orderId`, `studentId`, `provider` (`mock|razorpay`), `environment` (`mock|test|live`), `receipt`, `amount`/`amountPaise`, `currency`, `providerOrderId` (unique), `providerPaymentId` (unique partial), `status` (`pending|successful|failed`), `captureStatus` (`not_applicable|authorized|captured|failed`), `needsReconciliation`, `excessPayments[]`, `failureReason`, `refundStatus` (`not_required|not_requested|pending|processing|processed|refunded|failed`), `refundAmount`/`refundAmountPaise`, `refundReference` (unique partial), `refundReason`, `refundIdempotencyKey`, `refundError`, `refundRequestedAt`, `paidAt`, `refundedAt`. Unique partial index on `{ orderId }` where `status: 'successful'`.
5. **`counters`**: `key` (unique, e.g., `order-token:20261227`), `seq`.
6. **`webhookevents`**: `eventId` (unique), `eventType`, `provider`, `status` (`received|processing|processed|ignored|failed`), `paymentId`, `orderId`, `attempts`, `lastError`, `receivedAt`, `processedAt`.
7. **`feedbacks`**: `studentId`, `ratings.{foodQuality,taste,cleanliness,serviceSpeed,overallExperience}` (integers 1–5), `suggestions` (max 1000), `isRead`, `readBy`, `readAt`.
8. **`announcements`**: `title`, `description`, `imageUrl`, `imagePublicId`, `priority` (`low|medium|high`), `isPublished`, `isActive`, `publishedAt`, `expiresAt`, `createdBy`, `updatedBy`.

### ER Diagram

```mermaid
erDiagram
    USERS ||--o{ ORDERS : places
    USERS ||--o{ PAYMENTS : makes
    USERS ||--o{ FEEDBACKS : submits
    USERS ||--o{ MENUITEMS : creates_updates
    USERS ||--o{ ANNOUNCEMENTS : creates_updates
    ORDERS ||--o{ PAYMENTS : has_attempts
    ORDERS }o--|| MENUITEMS : "snapshots items"
    PAYMENTS ||--o{ WEBHOOKEVENTS : logged_by

    USERS {
        ObjectId _id PK
        string email UK
        string role
        boolean isActive
        boolean mustChangePassword
        number tokenVersion
    }
    MENUITEMS {
        ObjectId _id PK
        string name
        number price
        string category
        string imageUrl
        string imagePublicId
        boolean isAvailable
        boolean isActive
    }
    ORDERS {
        ObjectId _id PK
        ObjectId studentId FK
        string orderNumber UK
        number tokenNumber
        string tokenDate
        number totalAmountPaise
        string status
        ObjectId paymentId FK
    }
    PAYMENTS {
        ObjectId _id PK
        ObjectId orderId FK
        string provider
        string environment
        string providerOrderId UK
        string providerPaymentId UK
        string status
        string captureStatus
        string refundStatus
        string refundReference UK
    }
    COUNTERS {
        ObjectId _id PK
        string key UK
        number seq
    }
    WEBHOOKEVENTS {
        ObjectId _id PK
        string eventId UK
        string eventType
        string status
        ObjectId paymentId FK
    }
    FEEDBACKS {
        ObjectId _id PK
        ObjectId studentId FK
        object ratings
        boolean isRead
    }
    ANNOUNCEMENTS {
        ObjectId _id PK
        string title
        string priority
        boolean isPublished
        boolean isActive
        date expiresAt
    }
```

---

## 10. Authentication and Security

- **Password Security**: `User` pre-save hook hashes passwords with `bcryptjs` (salt rounds: 10); password field uses `select: false` so hashes are never returned in queries. Max 72 UTF-8 bytes validated to match bcrypt's input limit.
- **Session Revocation Without Redis**: Every JWT carries `{ id, tokenVersion }`. `protect` and `socketAuthMiddleware` compare it with `user.tokenVersion` in MongoDB—incrementing it on password change, staff reset, or deactivation instantly revokes old tokens.
- **Mandatory Temporary Password Change**: Admin-created accounts start with `mustChangePassword: true`. Both `ProtectedRoute` (frontend) and `protect` / `socketAuthMiddleware` (backend) enforce changing it before accessing any normal endpoint or Socket room.
- **Account Protection Rules**: Admins cannot deactivate their own account or the last active administrator. Students cannot register as Staff/Admin (`register` hardcodes `role: 'student'`).
- **API & Input Security**: `helmet()`, `compression()`, explicit `1mb` JSON limit, `express-rate-limit` (auth 20/15m, feedback 10/15m, payment 40/15m), `express-validator`, `escapeRegex()` on all search inputs, `timingSafeEqual` on HMAC signatures, magic-byte file verification, and CSV formula-injection escaping.
- **Socket.IO Security**: Authenticates JWT on handshake, rejects inactive or `mustChangePassword` users, assigns rooms server-side from DB `role`, and never emits private order or feedback data to other students.
- **Authorization Checks**: Object-level ownership checks enforce that students can only view their own orders, payments, and PDF invoices (`403` otherwise).

---

## 11. End-to-End Feature Workflows

### A. Login & Role Redirect

```mermaid
sequenceDiagram
    participant U as User Browser
    participant FE as Login.jsx + AuthContext
    participant BE as POST /api/auth/login
    participant DB as MongoDB (users)

    U->>FE: Enter email, password, role & submit
    FE->>BE: { email, password, role }
    BE->>DB: User.findOne({ email }).select('+password')
    DB-->>BE: User document
    BE->>BE: bcrypt.compare() + check role + check isActive
    BE-->>FE: 200 { token (id + tokenVersion), user }
    FE->>FE: Save token in localStorage, setUser(user)
    alt user.mustChangePassword === true
        FE-->>U: Navigate to /change-password
    else normal login
        FE-->>U: Navigate to /:role/dashboard & connect Socket.IO
    end
```

### B. Razorpay Checkout, Verification & Webhook Reconciliation

```mermaid
sequenceDiagram
    participant S as Student Browser
    participant FE as Checkout / Payment.jsx
    participant BE as Express Payment API
    participant RZP as Razorpay
    participant DB as MongoDB (tx)
    participant ST as Staff / Admin (Socket.IO)

    S->>FE: Click "Proceed to Payment"
    FE->>BE: POST /api/orders (items, instructions, idempotencyKey)
    BE->>DB: Recompute paise totals, create Order (pending_payment)
    FE->>BE: POST /api/payments/create { orderId }
    BE->>RZP: orders.create(amountPaise, INR, receipt)
    RZP-->>BE: razorpay_order_id
    BE->>DB: Save Payment (pending)
    BE-->>FE: Public keyId + Checkout options
    S->>RZP: Pay in Razorpay Hosted Checkout
    RZP-->>FE: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
    FE->>BE: POST /api/payments/verify
    BE->>BE: HMAC-SHA256 timingSafeEqual (uses DB order_id!)
    BE->>RZP: payments.fetch(razorpay_payment_id)
    BE->>DB: Transaction: mark Payment captured, Counter++ token, Order -> placed
    BE-->>ST: Emit order:created + payment:updated
    BE-->>FE: 200 Confirmed order + pickup token
    FE->>FE: Clear student cart, redirect to /student/orders
    Note over RZP,BE: Parallel/Backup: POST /api/payments/webhook<br/>verifies raw body + eventId dedupe and calls<br/>the same finalizeCapturedPaymentAndOrder()
```

### C. Order Cancellation & Razorpay Refund
1. Staff/Admin submits `CancellationDialog` with required reason → `PATCH /api/orders/:id/cancel`.
2. `cancelOrderWithRefund()` runs a MongoDB transaction updating `Order` to `cancelled` (recording `cancellationReason`, `cancelledBy`, `cancelledAt`, `statusHistory`) and setting `Payment.refundStatus = 'pending'` (or `'processed'` immediately for mock).
3. Outside the transaction, if `provider === 'razorpay'`, `initiateRazorpayRefund()` fetches existing Razorpay refunds first to avoid double-refunds, updates status to `processing`, calls `client.payments.refund({ speed: 'normal' })`, and updates status via `applyRefundStatusUpdate()`.
4. Emits `order:cancelled` and `refund:updated` to Staff, Admin, and the owning Student. Later `refund.processed` / `refund.failed` webhooks safely finalize the status.

### D. Menu Image Upload & Replacement
1. Admin selects a JPG/PNG/WebP image in `MenuFormModal` (`ImageUpload.jsx` shows instant `URL.createObjectURL` preview and revokes it on cleanup).
2. Axios sends `FormData` with field `image` (no forced `application/json` header).
3. `uploadMenuImage` parses into memory (max 5 MB) → `uploadMenuImageAsset()` validates magic bytes → streams to Cloudinary `canteen-management/menu` → returns `{ imageUrl, imagePublicId }`.
4. MongoDB saves the item. On edit replacement, the **old** asset is destroyed only **after** DB save succeeds; if DB save fails, the **new** asset is destroyed.
5. `emitMenuUpdated(menuItem)` refreshes Student Menu, Staff Availability, and Admin Menu tables in real time.

---

## 12. Testing and Error Handling

### Existing Validations
- **Frontend**: Required fields, password length (8+ chars, ≤72 bytes), matching confirm passwords, price decimal regex, max cart quantity (20), instruction length (500), suggestion length (1000), image MIME/size check, disabled submit buttons during requests.
- **Backend**: `express-validator` on every write/query endpoint, MongoDB ObjectId checks, schema min/max/enum constraints, magic-byte image inspection, HMAC-SHA256 verification, atomic conditional updates for concurrency.

### Error Handling Strategy
- Backend uses centralized error handling in `backend/server.js`: returns `400` for malformed JSON/validation, `401` for invalid/revoked JWT, `403` for RBAC/ownership/test-mode violations, `404` for missing records, `409` for concurrency/availability conflicts, `413` for >5 MB uploads, `429` for rate limits, and sanitized `500` messages in production (no stack traces leaked).
- Frontend wraps every data view in loading skeletons, empty states, error states with Retry, and `react-hot-toast` feedback.

### Key Manual / QA Test Cases

| ID | Scenario | Type | Expected Result |
|---|---|---|---|
| TC-01 | Register student with duplicate email | Negative | `409 Email already registered` |
| TC-02 | Login with valid credentials but wrong role selected | Negative | `403 Incorrect role selected` |
| TC-03 | Login with admin-created temp password & try `/api/menu` directly | Security | `403 MUST_CHANGE_PASSWORD`; redirected to `/change-password` |
| TC-04 | Deactivate user & call `/api/auth/me` with old JWT | Security | `401 Invalid or inactive account` |
| TC-05 | Two students log in sequentially on same browser | Isolation | Account A and Account B have separate `localStorage` carts |
| TC-06 | Tamper with price in `localStorage` cart before checkout | Security | Backend ignores client price & calculates authoritative DB paise |
| TC-07 | Submit `POST /api/payments/verify` twice with same payload | Idempotency | Single token, single `placed` order, no duplicate Socket event |
| TC-08 | Send `POST /api/payments/webhook` with invalid signature | Security | `400 Invalid webhook signature` |
| TC-09 | Replay same `x-razorpay-event-id` webhook | Idempotency | Returns `200 { status: "duplicate" }`, no duplicate state changes |
| TC-10 | Two staff members click "Start Preparing" simultaneously | Concurrency | First succeeds (`200`); second gets `409` conflict |
| TC-11 | Student tries `GET /api/invoices/<otherStudentOrderId>` | Security | `403 Access denied` |
| TC-12 | Upload `.exe` renamed to `.jpg` for menu item | Security | Rejected `400` by magic-byte inspection |
| TC-13 | Export CSV containing suggestion `=cmd\|'...'` | Security | Neutralized with leading `'` prefix |
| TC-14 | Student hits `GET /api/analytics/overview` | Security | `403 Access denied` |

---

## 13. Challenges and Improvements

### Existing Technical Limitations (Observed in Codebase)
1. **No Automated Test Suite**: `backend/package.json` `"test"` script is still a placeholder; verification relied on lint, build, startup checks, and manual testing.
2. **Legacy Local Placeholder SVGs on Render**: Seeded menu items point to `/uploads/menu/placeholders/*.svg` bundled in the repo (works fine), whereas any *new* local uploads would vanish on Render's ephemeral disk (solved by Cloudinary for all new uploads).
3. **Single-Process Socket.IO**: Works great for one Render instance; horizontal scaling to multiple instances would require a Socket.IO Redis adapter.
4. **In-Memory Analytics Chart Chunk**: `AnalyticsCharts` is lazy-loaded (`481.76 kB`) so initial load is fast, though Recharts itself is relatively heavy.
5. **Razorpay Test Mode Only Guard**: `backend/config/razorpay.js` intentionally rejects non-`rzp_test_` keys for safety until live production sign-off.
6. **Student Self-Cancellation & Unread-Only Staff Feedback**: Intentional Phase 2/3 product rules, not bugs.
7. **Note on `backend/services/analyticsService.js`**: `avgPreparationMinutes` compares `preparingEntry.updatedAt` to `preparedEntry.updatedAt`, which depends on those two entries being present in `statusHistory`. Check line 373 if you ever notice prep time missing. *(Verify in code during review—currently implemented to compute `prepared - preparing`.)*
8. **Unused Placeholder File**: `frontend/src/pages/shared/ComingSoon.jsx` remains in the repository though no active route points to it.

### Recommended Future Improvements
- Add automated integration tests (Jest/Vitest + Supertest + MongoDB Memory Server).
- Add a scheduled cleanup job or TTL policy for abandoned `pending_payment` orders.
- Add React Error Boundary around `<Suspense>` in `App.jsx` for graceful lazy-chunk failure recovery on flaky networks.
- Add structured logging (e.g., Pino/Winston) and error monitoring (e.g., Sentry).
- Add email notifications (e.g., password reset links, order receipts).
- Enable Razorpay Live Mode with a separate live webhook secret when moving beyond demo/testing.
- Add Socket.IO Redis adapter if scaling horizontally.

---

## 14. Interview Preparation

### Basic Questions
1. **Walk me through your project in 60 seconds.**  
   *Answer*: It's a full-stack MERN College Canteen Management System with three roles—Student, Staff, and Admin. Students browse a live menu, manage a per-account cart, pay online via Razorpay Test Mode, track real-time order progress with daily pickup tokens (`#001`, `#002`, ...), download PDF bills, submit 5-category feedback, and read priority announcements. Staff manage the live kitchen queue and menu availability, while Admins manage menu items (Cloudinary image uploads), user accounts, refunds, and MongoDB-aggregated sales analytics with CSV exports.

2. **Why did you use MongoDB instead of a relational database like MySQL?**  
   *Answer*: Order documents naturally embed immutable item snapshots (`items[]`) and `statusHistory[]`, avoiding expensive joins when rendering orders or generating bills. MongoDB Atlas also supports multi-document ACID transactions (for atomic payment confirmation + token generation) and powerful aggregation pipelines for analytics.

3. **How does authentication work in your app?**  
   *Answer*: On login (`POST /api/auth/login`), the backend verifies the password with `bcryptjs`, checks the selected role and `isActive` flag, and returns a JWT containing `{ id, tokenVersion }`. The frontend stores the token in `localStorage`, attaches it via an Axios request interceptor, and calls `GET /api/auth/me` on page refresh to restore the session.

### Intermediate Questions
4. **How do you revoke a JWT immediately if JWTs are stateless?**  
   *Answer*: Every `User` has a `tokenVersion` integer (default `0`) embedded in the JWT payload. On password change, admin password reset, or account deactivation, we increment `tokenVersion` in MongoDB. Both `protect` (HTTP) and `socketAuthMiddleware` (WebSocket) reject tokens whose `tokenVersion` doesn't match the database value.

5. **Why do you store prices in integer paise in `Order` and `Payment`?**  
   *Answer*: JavaScript uses IEEE-754 floating-point numbers, where math like `0.1 + 0.2 !== 0.3`. Storing amounts as integer paise (`₹90` → `9000` paise) guarantees exact arithmetic and matches Razorpay's API requirement (which expects integer paise).

6. **Why did you store an item snapshot inside `Order.items` instead of just referencing `MenuItem`?**  
   *Answer*: If an admin changes the price of Masala Dosa from ₹60 to ₹80 or soft-deletes it tomorrow, historical orders and downloadable PDF bills must still show ₹60 and the original dish name.

7. **How did you prevent two students on the same computer from seeing each other's cart?**  
   *Answer*: `CartContext.jsx` keys `localStorage` by the authenticated user's ID (`canteen_cart_<studentId>`). When a student logs out, in-memory state resets, and when another student logs in, only their own stored cart is loaded.

### Advanced & Architecture Questions
8. **How do you handle concurrent orders so two students never get the same pickup token?**  
   *Answer*: In `tokenService.js`, `allocateDailyToken()` uses MongoDB's atomic `Counter.findOneAndUpdate({ key: "order-token:<YYYYMMDD>" }, { $inc: { seq: 1 } }, { upsert: true })` inside the payment confirmation transaction, backed by a unique partial index on `{ tokenDate, tokenNumber }`. Even under simultaneous requests, MongoDB guarantees strictly unique sequential tokens.

9. **Why do you have both `POST /api/payments/verify` AND `POST /api/payments/webhook`? Couldn't the frontend handler be enough?**  
   *Answer*: No. A student might pay successfully and then lose internet or close the browser tab before the frontend calls `/verify`. Razorpay's webhook guarantees server-to-server delivery even if the browser dies. Both paths call the exact same idempotent `finalizeCapturedPaymentAndOrder()` function, and `WebhookEvent` deduplicates retries via a unique `eventId`.

10. **Why must `express.raw()` be mounted BEFORE `express.json()` for `/api/payments/webhook`?**  
    *Answer*: Razorpay computes the HMAC-SHA256 `X-Razorpay-Signature` over the exact raw HTTP request bytes. If `express.json()` parses and re-serializes the body, whitespace or key order changes would break the HMAC signature check.

11. **Why do you check `payments.fetch()` on Razorpay even after verifying the HMAC signature?**  
    *Answer*: A valid signature proves the callback came from Razorpay for our order, but it does **not** guarantee the payment is **captured** (it could be only `authorized`). Fetching the payment directly from Razorpay lets us verify `order_id`, `amount`, `currency`, and `status === 'captured' && captured === true` before giving out a kitchen token.

12. **What happens if a food item sells out *while* the student is paying on Razorpay?**  
    *Answer*: Inside `finalizeCapturedPaymentAndOrder()`, we never silently discard a captured payment. We persist the payment (`status: 'successful'`, `needsReconciliation: true`, `refundStatus: 'pending'`) and cancel the order with a clear reason so it can be refunded safely.

13. **How do you prevent double-refunds if the Razorpay Refund API times out?**  
    *Answer*: Before calling `client.payments.refund()`, `initiateRazorpayRefund()` fetches existing refunds for that payment from Razorpay and matches by `refundReference` or `notes.idempotencyKey`. It also transitions `refundStatus` to `'processing'` before calling the API, and `applyRefundStatusUpdate()` uses rank ordering so out-of-order webhooks can never downgrade a `processed` refund.

### Debugging, Scenario & QA Questions
14. **Your deployed Vercel app called `http://localhost:5000/api/auth/register`. Why?**  
    *Answer*: Vite embeds `VITE_*` variables into the static JS bundle at **build time**, not runtime. Either `VITE_API_URL` was set to `localhost` in Vercel or changed without redeploying. I fixed the codebase by creating `frontend/src/config/env.js` to fail loudly in production builds if `VITE_API_URL` is missing or points to `localhost`, and to normalize trailing `/api` segments.

15. **Cloudinary `api.ping()` succeeded, but menu image uploads returned `502`. How did you debug it?**  
    *Answer*: `imageStorageService.js` was swallowing the raw Cloudinary error and wrapping it as `502`. I tested a direct signed HTTPS upload with a real PNG buffer and inspected the `x-cld-error` header, which revealed HTTP `403: Request forbidden due to missing permissions (actions=["create"])`. I added safe non-secret error logging and returned the accurate `403` message.

16. **How did you cut the frontend initial bundle size?**  
    *Answer*: In `App.jsx`, I replaced eager imports of all 24 route pages with `React.lazy()` and `<Suspense>`, splitting heavy libraries like Recharts (`AnalyticsCharts`, `481.76 kB`) out of the initial load. Initial bundle dropped from `1,052.60 kB` to `398.63 kB` (~62% reduction).

17. **What security vulnerability exists when exporting user feedback or order reasons to CSV?**  
    *Answer*: CSV / spreadsheet formula injection—a string starting with `=`, `+`, `-`, or `@` executes as a formula in Excel/Google Sheets. In `reportService.js`, `escapeCsvCell()` prepends a single quote (`'`) to neutralize those values.

18. **As a QA engineer, how would you test order status concurrency?**  
    *Answer*: Open the same `placed` order in two Staff browser sessions (or send two parallel `PATCH /api/orders/:id/status` requests with `{ status: "preparing" }`). Only the first atomic `findOneAndUpdate({ _id, status: 'placed' })` should return `200`; the second must return `409 Conflict`, and `statusHistory` must contain exactly one `preparing` transition.

19. **Follow-up: Why did you call `initiateRazorpayRefund()` *outside* the MongoDB transaction?**  
    *Answer*: You should never hold a database transaction open across an external network call (like Razorpay's HTTP API)—it risks lock contention, long-running transactions, and timeouts, and you can't roll back an HTTP call if the DB commit later fails. Instead, we atomically commit `status: 'cancelled'` + `refundStatus: 'pending'` inside the transaction, then trigger the external refund API afterwards.

20. **Follow-up: How do you protect MongoDB search endpoints from ReDoS / NoSQL injection?**  
    *Answer*: All user search inputs pass through `escapeRegex()` before creating a `RegExp`, and `express-validator` strictly validates types, lengths, enums, and MongoDB ObjectIds (`isMongoId()`) before any query runs.
