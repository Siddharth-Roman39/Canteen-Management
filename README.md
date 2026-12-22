# Canteen Management System (MERN Stack)

A full-stack College Canteen Management System built with React, Vite, Tailwind CSS v4, Recharts, Node.js, Express, Socket.IO, PDFKit, and MongoDB Atlas.

## Completed Features

### Phase 1: UI, Menu & User Management
- Student registration, common role-based login (Student, Staff, Admin), JWT persistence, `tokenVersion` session invalidation, and mandatory temporary password changes (`/change-password`).
- Reusable responsive `DashboardLayout` with collapsible mobile drawer, active route indicators, and role-protected nested routes.
- Admin Menu Management (CRUD, local image upload up to 5 MB with magic-byte validation, soft deletion).
- Shared Staff & Admin Menu Availability management.
- Admin User Management (create Staff/Admin accounts, activate/deactivate accounts, reset Staff passwords).

### Phase 2: Cart, Checkout & Order Management
- Per-student `localStorage` cart (`CartContext`), server-side price & availability validation, special instructions (up to 500 chars), and idempotent pending order creation.
- Provider-abstracted `paymentService` + `mockPaymentProvider` (`PAYMENT_PROVIDER=mock`, disabled in production).
- Atomic daily pickup tokens (`Counter` model, `Asia/Kolkata` timezone, `#001` daily reset).
- Validated order lifecycle (`pending_payment -> placed -> preparing -> prepared -> completed`, plus `cancelled` with reason and automatic mock refund).
- Authenticated Socket.IO real-time synchronization across Student, Staff, and Admin.
- Authenticated A4 PDF bill download (`GET /api/invoices/:orderId`) via PDFKit.

### Phase 3: Feedback, Announcements & Analytics
- **Feedback System**: Five-category interactive star rating submission (Students), real-time Staff/Admin unread inbox, Mark as Read (soft archive preserving historical ratings), and rate-limited submission.
- **Announcements**: Priority-based announcements (`high`, `medium`, `low`) with optional image uploads (`backend/uploads/announcements/`), optional expiry dates, Staff publish & view, Admin full CRUD + publish/unpublish + soft delete, and live Socket.IO updates.
- **Admin Analytics & Reports**: MongoDB aggregation pipelines in `Asia/Kolkata` timezone with Recharts visualizations (revenue trend, daily order volume, order status distribution, category sales, best-selling items, peak ordering hours, feedback averages, rating distribution), fulfilment time metrics, date range filters, and formula-injection-safe CSV exports (`sales`, `orders`, `products`, `feedback`).

## Environment Variables

`backend/.env` (see `backend/.env.example`):
- `PORT=5000`
- `MONGO_URI=<your-mongodb-atlas-uri>`
- `CLIENT_URL=http://localhost:5173`
- `JWT_SECRET=<your-jwt-secret>`
- `NODE_ENV=development`
- `PAYMENT_PROVIDER=mock` (switch to `razorpay` for Razorpay Test Mode)
- `RAZORPAY_KEY_ID=`
- `RAZORPAY_KEY_SECRET=`
- `RAZORPAY_CURRENCY=INR`
- `CLOUDINARY_CLOUD_NAME=`
- `CLOUDINARY_API_KEY=`
- `CLOUDINARY_API_SECRET=`

`frontend/.env`:
- `VITE_API_URL=http://localhost:5000/api`

## Optional Cloudinary Image Migration

To preview migrating legacy local images in `backend/uploads/` to Cloudinary without modifying records:

```bash
cd backend
npm run migrate:cloudinary -- --dry-run
```

To execute the migration (original local files are preserved):

```bash
cd backend
npm run migrate:cloudinary
```

## Running Locally

### Backend
```bash
cd backend
npm install
npm run dev
```

Optional development seed scripts:
```bash
npm run seed:admin
npm run seed:menu
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Build & Lint
```bash
cd frontend
npm run lint
npm run build
```
