# EventHub: Event Ticket Booking Platform

A full-stack application where users find and book events and administrators manage them.
Built for the Incubyte Software Craftsperson Apprenticeship Assessment.

## Problem statement

Selling a limited number of seats is easy to get subtly wrong: two people can buy the last seat,
a failed request can leave half a booking behind, or a cancellation can return the same seats twice.

## Objectives

- Keep seat counts correct under concurrent use.
- Enforce every business rule on the server, with database constraints as a backstop.
- Develop the backend test-first, with the history visible in Git.

## Features and user roles

| Role | Can do |
|---|---|
| Visitor | Register, log in |
| USER | Browse upcoming events, search and filter, book tickets, view and cancel own bookings |
| ADMIN | Everything a USER can, plus dashboard summary and create, edit, delete events and add seats |

## Technology stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Fetch API, Lucide icons
- **Backend:** Node.js, Express, Zod, JWT, bcrypt, Helmet, CORS, rate limiting
- **Database:** PostgreSQL with Prisma ORM (driver adapter, `engineType = "client"`)
- **Testing:** Jest, Supertest, React Testing Library, a Playwright journey script

## Architecture

```
React -> REST + JWT -> routes -> middleware (auth, validation) -> controllers -> services -> Prisma -> PostgreSQL
```

Controllers handle HTTP only; services hold the business rules; repositories hold the database queries.
The booking service opens the transaction and passes it to the repositories, so their queries share it.
One error handler turns errors into `{ "message": "..." }` responses.

## Database schema

```
users 1 ──< bookings >── 1 events
```

| Table | Important columns and constraints |
|---|---|
| users | unique `email`, `password_hash`, `role` (USER or ADMIN) |
| events | unique `event_code`, `ticket_price DECIMAL(10,2)`, `CHECK 0 <= available_seats <= total_seats`, indexes on date and category |
| bookings | `tickets >= 1`, `unit_price`, `total_price = unit_price * tickets`, `status`, indexes on user and event, `ON DELETE RESTRICT` |

Migrations are in `backend/prisma/migrations/`.

## API

All routes except health, register and login need `Authorization: Bearer <token>`.

| Method and path | Access | Notes |
|---|---|---|
| GET `/api/health` | Public | |
| POST `/api/auth/register` | Public | `{ name, email, password }` |
| POST `/api/auth/login` | Public | returns `{ token, user }` |
| GET `/api/auth/me` | User | current user |
| GET `/api/events` | User | `page`, `limit`; admins may add `includePast=true` |
| GET `/api/events/search` | User | `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` |
| GET `/api/events/:id` | User | |
| POST `/api/events` | Admin | `{ eventCode, name, description, venue, category, eventDate, ticketPrice, totalSeats, imageUrl? }` |
| PUT `/api/events/:id` | Admin | same fields without `totalSeats` |
| DELETE `/api/events/:id` | Admin | 409 if the event has bookings |
| POST `/api/events/:id/add-seats` | Admin | `{ seats }` |
| POST `/api/events/:id/book` | User | `{ tickets }` |
| GET `/api/bookings/me` | User | own bookings only |
| POST `/api/bookings/:id/cancel` | Owner | |

Status codes: 400 invalid input, 401 not logged in, 403 wrong role, 404 not found, 409 rule conflict, 429 too many login attempts.

## Business rules

| # | Rule | Enforced by |
|---|---|---|
| 1, 2 | Unique event code on create and update | unique index, `eventService` |
| 3 | Tickets are a whole number, at least 1 | `bookingValidators`, CHECK |
| 4, 12 | No booking beyond available seats, or when sold out | conditional update, CHECK |
| 5 | Rejected bookings change nothing | transaction |
| 6 | Past events cannot be booked | conditional update |
| 7 | Booking stores user, event, tickets, total, date, status | `bookings` table |
| 8, 14 | Only the owner can see or cancel a booking | queries filtered by user id |
| 9 | Cancel only before the event starts | conditional update |
| 10, 11 | Seats restored once; no double cancellation | status change guards the restore |
| 13 | Only admins manage events | `requireRole('ADMIN')` |

Choices made where the brief was silent:

- An event with bookings (even cancelled ones) cannot be deleted, so history is kept.
- Seat totals change only through add-seats.
- A new event date must be in the future.
- Cancelling someone else's booking returns 404, so booking ids reveal nothing.

## Authentication and authorization

- Passwords are hashed with bcrypt (12 rounds) and never returned.
- Registration always creates a USER; a `role` sent by the client is discarded. There is no API to change roles.
- The role is read from the database on every request, not from the token.
- The frontend keeps the token in `localStorage`. This is simple but readable by injected scripts; an HttpOnly cookie would be stronger.

## Concurrency handling

Booking runs in one transaction:

```sql
UPDATE events SET available_seats = available_seats - :n
WHERE id = :id AND event_date > :now AND available_seats >= :n;
-- only if one row changed:
INSERT INTO bookings ...;
```

PostgreSQL locks the row being updated. A second buyer's UPDATE waits, then re-checks the condition
against the new seat count and matches nothing, so it gets a 409. Cancellation uses the same idea:
only one request can change a booking from CONFIRMED to CANCELLED, and only that request returns the seats.

The first implementation checked seats and then wrote them. The concurrency tests failed against it,
and that history is kept in Git.

## Folder structure

```
backend/   src/{config,controllers,services,repositories,routes,middleware,validators,utils}  prisma/  tests/
frontend/  src/{components,pages,layouts,context,services,utils,tests}
docs/      TEST_REPORT.md, screenshots/, e2e-journeys.js
prompts/   AI conversation exports
```

## Setup

**Prerequisites:** Node.js 20 or newer, npm, PostgreSQL 14 or newer (developed on Node 22 and PostgreSQL 16).

1. **PostgreSQL:** create two databases, `eventhub` and `eventhub_test`.
   ```sql
   CREATE DATABASE eventhub;
   CREATE DATABASE eventhub_test;
   ```
2. **Backend**
   ```bash
   cd backend
   npm install
   cp .env.example .env      # Windows: copy .env.example .env
   ```
3. **Environment variables** in `backend/.env`:

   | Variable | Purpose |
   |---|---|
   | `DATABASE_URL` | development database |
   | `TEST_DATABASE_URL` | test database; its name must end in `_test` and it is wiped on every run |
   | `JWT_SECRET` | long random string |
   | `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `PORT` | optional |
   | `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | used by the seed to create the admin |

4. **Migrate and seed**
   ```bash
   npm run migrate
   npm run seed
   ```
5. **Run**
   ```bash
   npm run dev                              # API on http://localhost:4000
   cd ../frontend && npm install && npm run dev   # app on http://localhost:5173
   ```

### Admin login

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (8 characters or more) before seeding, then log in with them.
The seed is safe to run again and refuses to promote an existing normal user.

## Tests

```bash
cd backend && npm test          # or: npm run test:coverage
cd frontend && npm test
```

Actual results: [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

## Screenshots

| | |
|---|---|
| ![Login](docs/screenshots/01-login.png) | ![Register](docs/screenshots/02-register.png) |
| ![Events](docs/screenshots/03-events.png) | ![Booking confirmed](docs/screenshots/04-booking-confirmed.png) |
| ![My bookings](docs/screenshots/05-my-bookings.png) | ![Cancel confirmation](docs/screenshots/06-cancel-confirmation.png) |
| ![Admin dashboard](docs/screenshots/07-admin-dashboard.png) | ![Add event](docs/screenshots/08-add-event.png) |
| ![Manage events](docs/screenshots/09-manage-events.png) | ![Sold out](docs/screenshots/10-sold-out.png) |
| ![Mobile](docs/screenshots/11-mobile-events.png) | |

## Known limitations

- - Migrations were applied with `psql` in the AI development environment, because Prisma's engine download was blocked there. `npm run migrate` was then verified on Windows.
  
- `npm audit` reports advisories in Prisma CLI dependencies, Zod 3 and React Router 6. Fixing them needs
  major-version upgrades, which have not been done or tested.
- No refresh tokens or token revocation; logout only removes the token in the browser.
- The rate limiter keeps counts in memory, so it suits a single server.
- Not deployed. The frontend expects the API under `/api` on the same origin (the Vite proxy does this locally).

## Future enhancements

Deployment, HttpOnly cookie sessions, payments, email confirmations and image uploads.

# My AI Usage

**Tool used:** Claude (Anthropic).

- **Architecture and planning:** I gave Claude a detailed requirements prompt. It proposed the architecture,
  schema, API and TDD roadmap, which I approved after adding corrections about the co-author format,
  secure admin seeding and putting mandatory features first.
- **Code, tests and documentation:** Claude generated the backend, frontend, tests, migrations, seed data
  and this README, and made the Git commits under my name with a co-author trailer.
- **Test design:** Claude wrote tests before each backend feature, ran them to see them fail, then implemented.
  On the frontend, the booking panel, booking card and route guard were test-first; the remaining pages were
  checked by the end-to-end script rather than written test-first.
- **Debugging:** the main issues were a blocked Prisma engine download, a Babel version conflict and the
  oversell race exposed by the concurrency tests.
- **Review and refactoring:** Claude audited its own work, which led to the fixes for oversized requests and
  for rescheduling events into the past.
- **History note:** one pair of frontend setup and test commits was redone before anything was pushed, because
  the first test commit claimed a run that a failed install had prevented.
- **Verification:** automated tests, a production build and the four user journeys in a real browser.
- **Effect on workflow:** most of the implementation happened in a single AI session, so commits are close
  together in time.

### What I reviewed and decided myself

- I wrote the requirements prompt, approved the plan and added corrections on the co-author format, admin seeding and putting mandatory features first.
- I set up the project on my Windows laptop, ran the migrations and seed, and ran the backend and frontend tests.
- I tested booking, cancellation and admin event management in the browser.
- I asked for the app to be checked against the assessment PDF. That found a missing Book button on the event cards, which was then added.

### What I learned about using AI responsibly

- AI made development much faster, but its work still has to be checked against the original requirements. A long prompt was not a replacement for the assessment PDF.
- Passing tests did not mean every requirement was met. The Book button was missing while all tests passed.
- Running the project myself was necessary, because the AI environment was different from my laptop.
- My workflow moved from writing each part by hand to giving requirements, testing the result and asking for fixes. I still need to study the code so that I can explain and change it.

_Claude drafted these two subsections from the steps I took, and I reviewed them._