# SwiftParcel Backend API

Node.js, Express, and MongoDB (Mongoose) REST API for the **SwiftParcel Courier Booking & Tracking System**.

## Prerequisites

- Node.js 18+
- MongoDB Server running locally (default `mongodb://127.0.0.1:27017/swiftparcel`) or a MongoDB Atlas connection string

## Environment Setup

1. Copy `.env.example` to `.env`:
   ```powershell
   copy .env.example .env
   ```
2. Configure variables in `backend/.env`:
   - `PORT=5000`
   - `JWT_SECRET=<your-jwt-secret>`
   - `DATABASE_URL=mongodb://127.0.0.1:27017/swiftparcel`
   - `FRONTEND_URL=http://localhost:5173`

## Install Dependencies

```powershell
cd backend
npm install
```

## Seed Initial Hubs

Seeds **3 courier hubs** (`BOM-01`, `DEL-01`, `BLR-01`) idempotently without inserting duplicates on repeat runs:

```powershell
npm run seed
```

## Run Server

```powershell
# Development mode with nodemon
npm run dev

# Production mode
npm start
```

## Run Tests

Runs automated Express + MongoDB integration tests against a dedicated test database (`swiftparcel_test`):

```powershell
npm test
```

## Mongoose Models (Collections)

1. `Customer` (`customers`) — `name`, `email` (unique), `passwordHash` (`select: false`), `role` (`customer` | `agent`), timestamps
2. `Hub` (`hubs`) — `code` (unique), `name`, `city`, `capacity`, `isActive`, timestamps
3. `Parcel` (`parcels`) — `trackingId` (unique), `customerId` (ref `Customer`), `customerEmail`, `originHub`, `destinationCity`, `weightKg`, `serviceType` (`standard` | `express`), `status`, `charge`, timestamps

## API Endpoints

- `POST /api/v1/auth/register` — Register a customer (`201`)
- `POST /api/v1/auth/login` — Authenticate customer/agent and issue JWT (`200`)
- `GET /api/v1/hubs` — Retrieve hubs from MongoDB (`200`, cached 60s with `X-Cache: MISS` / `HIT`)
- `PATCH /api/v1/hubs/:id` — Agent-only hub update (`200`, invalidates hubs cache)
- `POST /api/v1/parcels` — Book parcel with tariff `₹50 + ₹20 × weightKg` (`× 1.5` express) (`201`, emits `parcel-booked` async notification logging `NOTIFY done`)
- `GET /api/v1/parcels/my` — List authenticated user's parcels (`200`)
- `PATCH /api/v1/parcels/:trackingId/cancel` — Cancel booked parcel (`200`)
- `PATCH /api/v1/parcels/:trackingId/status` — Agent-only status update (`200`)
