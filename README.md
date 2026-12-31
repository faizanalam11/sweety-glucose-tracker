# Sweety, a blood glucose tracker

Sweety is a small web app for recording up to four blood glucose readings a day and reviewing daily, month-to-date, and previous-month reports.

This is a tracker only. It does not give medical advice.

## Stack

- React (Vite) frontend with Recharts
- Node.js + Express API
- PostgreSQL database
- Optional Redis report cache
- bcrypt password hashing and JWT login

## Prerequisites

- Node.js 22+
- Docker Desktop (for PostgreSQL, Redis, or full-stack Compose)

## Install

```bash
npm run install:all
```

## Database setup

1. Copy environment variables:

```bash
copy .env.example .env
```

On macOS/Linux use `cp .env.example .env`. Set a strong `JWT_SECRET` in `.env`.

2. Start PostgreSQL (and Redis) with Docker:

```bash
npm run db:up
```

The compose file starts Postgres on port 55433 so it does not clash with a local Postgres install, and Redis on port 6379.

To run the full stack (PostgreSQL, Redis, API, and built React client behind nginx) in Docker instead:

```bash
docker compose up --build
```

Then open [http://localhost:5173](http://localhost:5173). Stop the local dev servers first so ports 4000 and 5173 are free.

3. Create tables and seed a demo user:

```bash
npm run migrate
npm run seed
```

Demo login:

- Email: `demo@sweety.local`
- Password: `DemoPass123`

## Run

In two terminals:

```bash
npm run server
npm run client
```

Or run both together with `npm run dev`.

- Frontend: [http://localhost:5173](http://localhost:5173)
- API: [http://localhost:4000](http://localhost:4000)
- Liveness: `GET /api/health`
- Readiness (Postgres + Redis status): `GET /api/ready`

## Tests

```bash
npm test              # Server unit, property-based, and API integration tests
npm run test:client   # Client unit and React Testing Library tests
npm run test:all      # Run both server and client test suites
npm run smoke         # Smoke test against running API on localhost:4000
```

## Features

- Sign up and log in; each user only sees their own readings
- Add, view, edit, and delete readings (chronological slot order)
- Slots: Morning (fasting), After breakfast, After lunch, After dinner
- Validation for required value, 40 to 600 whole numbers, one reading per slot, max 4 per day (Add disabled at 4/4), and no future dates
- Daily report with each slot, month-to-date, and previous month showing average (1 decimal), highest, lowest, and count
- Monthly line chart (Recharts) for month-to-date and previous month
- Paginated `GET /api/readings?page=1&limit=20` endpoint
- Optional Redis report caching (`X-Cache: HIT` / `MISS`), invalidated on reading writes
- Friendly empty states when a period has no readings

## Notes

Assumptions:

- Dates are calendar dates in the user's local timezone. A reading cannot be dated after today.
- The monthly report is always the previous full calendar month relative to the selected date, matching the assignment example (15 Oct gives 1 to 30 Sep).
- With only four named slots, the "one reading per slot" rule already limits a day to four readings. The API still returns "You can add only 4 readings per day." if a fifth insert is attempted.
- JWT is stored in `localStorage` for this proof of concept.
- Redis is optional; if `REDIS_URL` is unset or unreachable, the API degrades cleanly to PostgreSQL.
- Docker is used for Postgres/Redis so setup stays predictable on machines that already have local services installed.

What I would improve with more time:

- HttpOnly cookie sessions instead of `localStorage` tokens
- BullMQ daily reminder job for users with fewer than 4 readings
- Doctor role to view reports for assigned patients

## Environment variables

See `.env.example`:

- `PORT`
- `JWT_SECRET`
- `CLIENT_ORIGIN`
- `DATABASE_URL`
- `REDIS_URL` (optional)
