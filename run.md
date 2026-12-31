# How to Run the Canteen Management System

Follow these steps to run both the **Backend** (Express + Socket.IO + MongoDB Atlas) and **Frontend** (React + Vite) locally.

---

## Prerequisites

- **Node.js** `>= 20.0.0` (`node -v`)
- **npm** (included with Node.js)
- Configured environment files (already present locally; do not commit them):
  - `backend/.env` (see `backend/.env.example`)
  - `frontend/.env` (see `frontend/.env.example`)

---

## Quick Start (2 Terminals)

### Terminal 1 — Start the Backend (`http://localhost:5000`)

```powershell
cd "c:\Desktop\Canteen Management System\backend"
npm install
npm run dev
```

Wait until you see:
```text
MongoDB Connected: <atlas-host>
Server running on port 5000
```

Quick health check (optional): open **http://localhost:5000/api/health** in your browser. It should show:
```json
{ "success": true, "message": "Canteen Management API", "database": "Connected" }
```

### Terminal 2 — Start the Frontend (`http://localhost:5173`)

```powershell
cd "c:\Desktop\Canteen Management System\frontend"
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

> **Note:** After the first time, you can skip `npm install` unless `package.json` changes.

---

## Stop the Servers

In each terminal, press `Ctrl + C`.

---

## Useful Optional Commands

### Seed Data (one-time / development only)
```powershell
cd "c:\Desktop\Canteen Management System\backend"
npm run seed:admin   # Creates initial admin (from ADMIN_* vars in backend/.env)
npm run seed:menu    # Adds 18 sample menu items (skips duplicates)
```

### Frontend Lint & Production Build
```powershell
cd "c:\Desktop\Canteen Management System\frontend"
npm run lint
npm run build
```

### Payment Mode (`backend/.env`)
- `PAYMENT_PROVIDER=mock` — Development mock payment (no Razorpay checkout popup).
- `PAYMENT_PROVIDER=razorpay` — Razorpay Test Mode checkout (requires `RAZORPAY_KEY_ID` starting with `rzp_test_`).

Restart the backend server after changing anything in `backend/.env`.

### Legacy Local Image Migration (optional)
```powershell
cd "c:\Desktop\Canteen Management System\backend"
npm run migrate:cloudinary -- --dry-run   # Preview only
npm run migrate:cloudinary                # Upload local JPG/PNG/WebP images to Cloudinary
```

---

## Troubleshooting

- **Port already in use (`EADDRINUSE`):**
  Find the process using port `5000` or `5173` and stop it:
  ```powershell
  Get-NetTCPConnection -LocalPort 5000,5173 -ErrorAction SilentlyContinue | Select-Object LocalPort,OwningProcess
  Stop-Process -Id <PID> -Force
  ```
- **Frontend calls wrong API URL:**
  Verify `frontend/.env` has:
  ```env
  VITE_API_URL=http://localhost:5000/api
  VITE_SOCKET_URL=http://localhost:5000
  VITE_ASSET_URL=http://localhost:5000
  ```
  Then restart `npm run dev`.
- **Cloudinary 403 upload error:**
  Ensure the API key in `backend/.env` has **Create/Upload**, **Update**, and **Delete** permissions in the Cloudinary Console.
