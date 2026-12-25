# Canteen Management System (MERN Stack)

A full-stack College Canteen Management System built with React, Vite, Tailwind CSS v4, Recharts, Node.js, Express, Socket.IO, PDFKit, Razorpay, Cloudinary, and MongoDB Atlas.

## Completed Features

- **Authentication & Security**: Student registration, common role-based login (Student, Staff, Admin), JWT with `tokenVersion` session revocation, mandatory temporary password changes, `helmet` security headers, `compression`, `express-rate-limit` (named import), and strict RBAC.
- **Menu & Image Management**: Admin CRUD, Staff/Admin live availability toggle, Cloudinary uploads (`canteen-management/menu`, `canteen-management/announcements`, max 5 MB, JPEG/PNG/WebP magic-byte validation), safe replacement/cleanup, and backward-compatible local placeholder SVGs.
- **Cart, Checkout & Ordering**: Per-student `localStorage` cart, server-side price/availability validation, special instructions, atomic daily pickup tokens (`Asia/Kolkata` timezone), and validated status transitions (`pending_payment -> placed -> preparing -> prepared -> completed`, plus `cancelled`).
- **Payments, Webhooks & Refunds**:
  - Provider-abstracted `paymentService` supporting `PAYMENT_PROVIDER=mock` (dev only) and `PAYMENT_PROVIDER=razorpay` (Test Mode).
  - Server-side HMAC-SHA256 signature verification + Razorpay payment capture verification.
  - Durable idempotent webhook endpoint (`POST /api/payments/webhook`) verified against `RAZORPAY_WEBHOOK_SECRET` using raw request body and `WebhookEvent` deduplication (`x-razorpay-event-id`).
  - Supported webhook events: `payment.captured`, `payment.failed`, `order.paid`, `refund.created`, `refund.processed`, `refund.failed`.
  - Real Razorpay Test Mode refunds (`speed: 'normal'`) on cancelled paid orders with pre-refund reconciliation, idempotency keys, and out-of-order status protection.
  - Excess captured payment recording and payment-status reconciliation endpoint (`POST /api/payments/reconcile`).
- **Real-Time Sync**: Authenticated Socket.IO rooms (`user:{id}`, `role:staff`, `role:admin`, `authenticated:menu`) synchronizing orders, payments, refunds, menu availability, feedback, and announcements.
- **PDF Bills**: Authenticated A4 PDF downloads (`GET /api/invoices/:orderId`) generated from saved order/payment snapshots.
- **Feedback, Announcements & Analytics**: Five-category feedback with Staff/Admin unread inbox, priority announcements with optional expiry, MongoDB-aggregated Admin Analytics with Recharts, and formula-injection-safe CSV exports.

## Environment Variables

### `backend/.env` (see `backend/.env.example`)
- `PORT=5000`
- `NODE_ENV=development`
- `MONGO_URI=<your-mongodb-atlas-uri>`
- `CLIENT_URL=http://localhost:5173` (comma-separated origins supported in production)
- `JWT_SECRET=<your-jwt-secret>`
- `PAYMENT_PROVIDER=mock` (set to `razorpay` for Razorpay Test Mode)
- `RAZORPAY_KEY_ID=<rzp_test_...>`
- `RAZORPAY_KEY_SECRET=<your-secret>`
- `RAZORPAY_CURRENCY=INR`
- `RAZORPAY_WEBHOOK_SECRET=<your-webhook-secret>`
- `CLOUDINARY_CLOUD_NAME=<your-cloud-name>`
- `CLOUDINARY_API_KEY=<your-api-key>`
- `CLOUDINARY_API_SECRET=<your-api-secret>`

### `frontend/.env` (see `frontend/.env.example`)
- `VITE_API_URL=http://localhost:5000/api`
- `VITE_SOCKET_URL=http://localhost:5000`
- `VITE_ASSET_URL=http://localhost:5000`

## Running Locally

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend
cd frontend
npm install
npm run dev
```

Optional scripts (backend):
```bash
npm run seed:admin
npm run seed:menu
npm run migrate:cloudinary -- --dry-run
```

## Cloudinary Permissions
The API key used for `CLOUDINARY_API_KEY` must have **Create/Upload**, **Update**, and **Delete** permissions for `canteen-management/menu` and `canteen-management/announcements`.

## Razorpay Webhook Setup (After Deployment)
1. Deploy backend to Render and note the public HTTPS URL.
2. In **Razorpay Dashboard → Settings → Webhooks**, add:
   `https://<your-backend-domain>/api/payments/webhook`
3. Set a dedicated Webhook Secret and save it as `RAZORPAY_WEBHOOK_SECRET` in Render.
4. Enable events: `payment.captured`, `payment.failed`, `order.paid`, `refund.created`, `refund.processed`, `refund.failed`.

## Deployment Overview
- **Database**: MongoDB Atlas
- **Images**: Cloudinary
- **Backend (Render)**: Root dir `backend`, Build `npm install`, Start `npm start`, set all backend env vars.
- **Frontend (Vercel)**: Root dir `frontend`, Build `npm run build`, Output `dist` (includes `frontend/vercel.json` for SPA rewrites), set `VITE_API_URL`, `VITE_SOCKET_URL`, `VITE_ASSET_URL`.
