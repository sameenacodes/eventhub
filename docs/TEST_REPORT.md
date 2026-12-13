# Test report

Generated 2026-12-13 08:52 UTC from actual runs on Node v22.23.5 and PostgreSQL 16.

## Backend (Jest and Supertest against a real PostgreSQL test database)

```
PASS tests/auth.login.test.js
  POST /api/auth/login
    ✓ returns a JWT that unlocks protected endpoints (651 ms)
    ✓ answers 401 with the same message for incorrect password (528 ms)
    ✓ answers 401 with the same message for unknown email (270 ms)
    ✓ rejects a missing password with 400 (275 ms)
  protected endpoints
    ✓ rejects a request without a token (276 ms)
    ✓ rejects a garbage token (267 ms)
    ✓ rejects a wrongly signed token (246 ms)
    ✓ rejects a expired token (264 ms)
    ✓ rejects a valid token whose user no longer exists (267 ms)
  authentication rate limit
    ✓ blocks further attempts with 429 once the limit is reached (278 ms)
PASS tests/auth.register.test.js
  POST /api/auth/register
    ✓ creates a user and never returns the password or its hash (290 ms)
    ✓ stores a bcrypt hash instead of the password (529 ms)
    ✓ rejects a duplicate email regardless of letter case (600 ms)
    ✓ rejects invalid email with 400 (23 ms)
    ✓ rejects missing name with 400 (14 ms)
    ✓ rejects missing email with 400 (21 ms)
    ✓ rejects missing password with 400 (14 ms)
    ✓ rejects short password with 400 (16 ms)
    ✓ ignores an attempt to register as ADMIN (269 ms)
PASS tests/events.manage.test.js
  create event
    ✓ lets an admin create an event with all seats available (44 ms)
    ✓ forbids a normal user (21 ms)
    ✓ requires authentication (18 ms)
    ✓ rejects a duplicate event code regardless of letter case (102 ms)
    ✓ rejects a missing name (34 ms)
    ✓ rejects a missing venue (21 ms)
    ✓ rejects a negative price (27 ms)
    ✓ rejects a price with three decimals (17 ms)
    ✓ rejects zero seats (18 ms)
    ✓ rejects fractional seats (17 ms)
    ✓ rejects an invalid date (17 ms)
    ✓ rejects a past date (17 ms)
    ✓ rejects a non-http image URL (20 ms)
  update event
    ✓ lets an admin update the details but not the seat counts (28 ms)
    ✓ rejects changing the code to one that already exists (26 ms)
    ✓ forbids a normal user (32 ms)
    ✓ answers 404 for an unknown event and 400 for a bad id (31 ms)
  delete event
    ✓ lets an admin delete an event without bookings (33 ms)
    ✓ forbids a normal user (26 ms)
    ✓ answers 404 for an unknown event (22 ms)
  add seats
    ✓ increases total and available seats (19 ms)
    ✓ rejects 0 seats (19 ms)
    ✓ rejects -3 seats (18 ms)
    ✓ rejects 1.5 seats (17 ms)
    ✓ rejects "5" seats (16 ms)
    ✓ forbids a normal user (18 ms)
    ✓ answers 404 for an unknown event (23 ms)
  database constraints
    ✓ the database itself refuses -1 available seats (18 ms)
    ✓ the database itself refuses 101 available seats (26 ms)
  rescheduling
    ✓ rejects moving an event into the past (32 ms)
    ✓ still allows editing a past event when its date is unchanged (23 ms)
PASS tests/seedAdmin.test.js
  initial admin seed
    ✓ creates an ADMIN from environment values with a bcrypt hash (544 ms)
    ✓ can be run twice without creating a second admin (268 ms)
    ✓ refuses to run without ADMIN_EMAIL (12 ms)
    ✓ refuses to run without ADMIN_PASSWORD (9 ms)
    ✓ never promotes an existing normal user to ADMIN (12 ms)
PASS tests/booking.create.test.js
  POST /api/events/:id/book
    ✓ books 1 ticket(s), stores the record and reduces seats (68 ms)
    ✓ books 3 ticket(s), stores the record and reduces seats (27 ms)
    ✓ keeps the price paid when the event price changes later (27 ms)
    ✓ rejects a ticket quantity of 0 (20 ms)
    ✓ rejects a ticket quantity of -1 (40 ms)
    ✓ rejects a ticket quantity of 1.5 (23 ms)
    ✓ rejects a ticket quantity of "2" (24 ms)
    ✓ rejects a ticket quantity of null (22 ms)
    ✓ rejects a ticket quantity of undefined (24 ms)
    ✓ rejects more tickets than are available without changing anything (28 ms)
    ✓ rejects a sold-out event without changing anything (28 ms)
    ✓ rejects a past event without changing anything (26 ms)
    ✓ answers 404 for an event that does not exist (21 ms)
    ✓ requires authentication (31 ms)
    ✓ protects booking history: an event with bookings cannot be deleted (120 ms)
PASS tests/booking.cancel.test.js
  GET /api/bookings/me
    ✓ returns only my bookings, with event details (72 ms)
    ✓ requires authentication (15 ms)
  POST /api/bookings/:id/cancel
    ✓ cancels the booking and restores the seats (46 ms)
    ✓ does not let another user (or an admin) cancel it (61 ms)
    ✓ refuses a second cancellation and restores seats only once (49 ms)
    ✓ restores seats once when cancel requests arrive together (71 ms)
    ✓ refuses to cancel once the event has started (37 ms)
    ✓ answers 404 for an unknown booking (25 ms)
PASS tests/events.query.test.js
  GET /api/events
    ✓ lists only upcoming events, soonest first (12 ms)
    ✓ paginates (8 ms)
    ✓ requires authentication (2 ms)
    ✓ includes past events only for an admin who asks (14 ms)
    ✓ rejects page=0 (4 ms)
    ✓ rejects limit=101 (10 ms)
    ✓ rejects limit=abc (3 ms)
  GET /api/events/search
    ✓ filters by name (10 ms)
    ✓ filters by venue (9 ms)
    ✓ filters by category (6 ms)
    ✓ filters by date range (6 ms)
    ✓ filters by price range (6 ms)
    ✓ filters by combined filters (8 ms)
    ✓ rejects a reversed price range (4 ms)
    ✓ rejects a reversed date range (3 ms)
    ✓ rejects a invalid date (3 ms)
  GET /api/events/:id
    ✓ returns one event (6 ms)
    ✓ answers 404 when it does not exist (4 ms)
PASS tests/booking.concurrency.test.js
  concurrent booking
    ✓ two buyers cannot both take the last 2 seats (70 ms)
    ✓ ten buyers for 5 seats produce exactly 5 bookings (141 ms)
PASS tests/authorization.test.js
  role authorization
    ✓ lets an ADMIN through (107 ms)
    ✓ answers 403 to a normal USER (20 ms)
PASS tests/errors.test.js
  bad requests
    ✓ malformed JSON gets 400 (5 ms)
    ✓ an oversized body gets 413, not 500 (3 ms)
    ✓ unknown routes get 404 (2 ms)
-----------------------|---------|----------|---------|---------|-------------------
File                   | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-----------------------|---------|----------|---------|---------|-------------------
All files              |   97.85 |     91.2 |   97.33 |   98.22 |                   
 src                   |      95 |      100 |       0 |     100 |                   
  app.js               |      95 |      100 |       0 |     100 |                   
 src/config            |    90.9 |       75 |     100 |     100 |                   
  env.js               |   83.33 |       75 |     100 |     100 | 5,13              
  prisma.js            |     100 |      100 |     100 |     100 |                   
 src/controllers       |     100 |      100 |     100 |     100 |                   
  authController.js    |     100 |      100 |     100 |     100 |                   
  bookingController.js |     100 |      100 |     100 |     100 |                   
  eventController.js   |     100 |      100 |     100 |     100 |                   
 src/middleware        |   95.74 |    90.47 |     100 |   95.34 |                   
  auth.js              |     100 |      100 |     100 |     100 |                   
  errorHandler.js      |   81.81 |    83.33 |     100 |   81.81 | 18-19             
  rateLimit.js         |     100 |      100 |     100 |     100 |                   
  validate.js          |     100 |       80 |     100 |     100 | 7                 
 src/repositories      |     100 |      100 |     100 |     100 |                   
  eventRepository.js   |     100 |      100 |     100 |     100 |                   
  userRepository.js    |     100 |      100 |     100 |     100 |                   
 src/routes            |     100 |       50 |     100 |     100 |                   
  authRoutes.js        |     100 |       50 |     100 |     100 | 11                
  bookingRoutes.js     |     100 |      100 |     100 |     100 |                   
  eventRoutes.js       |     100 |      100 |     100 |     100 |                   
 src/services          |   98.29 |    94.44 |     100 |   97.75 |                   
  authService.js       |   95.65 |    83.33 |     100 |   94.73 | 19                
  bookingService.js    |     100 |      100 |     100 |     100 |                   
  eventService.js      |   97.95 |    95.83 |     100 |   97.05 | 10                
  seedAdmin.js         |     100 |       90 |     100 |     100 | 10                
 src/utils             |     100 |      100 |     100 |     100 |                   
  AppError.js          |     100 |      100 |     100 |     100 |                   
  asyncHandler.js      |     100 |      100 |     100 |     100 |                   
 src/validators        |   97.14 |      100 |    90.9 |   97.05 |                   
  authValidators.js    |     100 |      100 |     100 |     100 |                   
  bookingValidators.js |     100 |      100 |     100 |     100 |                   
  eventValidators.js   |   96.15 |      100 |      90 |      96 | 21                
-----------------------|---------|----------|---------|---------|-------------------
Test Suites: 10 passed, 10 total
Tests:       103 passed, 103 total
Snapshots:   0 total
Time:        9.529 s, estimated 10 s
Ran all test suites.
```

## Frontend (Jest and React Testing Library)

```
PASS src/tests/EventCard.test.jsx
  ✓ lets the user choose a quantity and book from the card (163 ms)
  ✓ disables the button when the event is sold out (10 ms)
  ✓ disables the button when the event is already started (18 ms)

PASS src/tests/BookingPanel.test.jsx
  ✓ shows the total for the chosen quantity and books it (55 ms)
  ✓ blocks a quantity of "0" (25 ms)
  ✓ blocks a quantity of "6" (24 ms)
  ✓ blocks a quantity of "1.5" (34 ms)
  ✓ blocks a quantity of "" (17 ms)
  ✓ disables booking when the event is sold out (8 ms)
  ✓ disables booking when the event is already started (5 ms)
  ✓ shows the reason when the server rejects the booking (21 ms)

PASS src/tests/BookingCard.test.jsx
  ✓ asks for confirmation before cancelling (60 ms)
  ✓ offers no cancellation for a cancelled booking (3 ms)
  ✓ offers no cancellation for a past booking (2 ms)

  console.warn
    ⚠️ React Router Future Flag Warning: React Router will begin wrapping state updates in `React.startTransition` in v7. You can use the `v7_startTransition` future flag to opt-in early. For more information, see https://reactrouter.com/v6/upgrading/future#v7_starttransition.

       5 |
       6 | const visitAdmin = (user) =>
    >  7 |   render(
         |         ^
       8 |     <AuthContext.Provider value={{ user, loading: false }}>
       9 |       <MemoryRouter initialEntries={['/admin']}>
      10 |         <Routes>

      at warn (node_modules/react-router/lib/deprecations.ts:9:13)
      at warnOnce (node_modules/react-router/lib/deprecations.ts:14:3)
      at logDeprecation (node_modules/react-router/lib/deprecations.ts:26:5)
      at logV6DeprecationWarnings (node_modules/react-router/lib/components.tsx:257:25)
      at commitHookEffectListMount (node_modules/react-dom/cjs/react-dom.development.js:23189:26)
      at commitPassiveMountOnFiber (node_modules/react-dom/cjs/react-dom.development.js:24970:11)
      at commitPassiveMountEffects_complete (node_modules/react-dom/cjs/react-dom.development.js:24930:9)
      at commitPassiveMountEffects_begin (node_modules/react-dom/cjs/react-dom.development.js:24917:7)
      at commitPassiveMountEffects (node_modules/react-dom/cjs/react-dom.development.js:24905:3)
      at flushPassiveEffectsImpl (node_modules/react-dom/cjs/react-dom.development.js:27078:3)
      at flushPassiveEffects (node_modules/react-dom/cjs/react-dom.development.js:27023:14)
      at node_modules/react-dom/cjs/react-dom.development.js:26808:9
      at flushActQueue (node_modules/react/cjs/react.development.js:2667:24)
      at act (node_modules/react/cjs/react.development.js:2582:11)
      at node_modules/@testing-library/react/dist/act-compat.js:46:25
      at renderRoot (node_modules/@testing-library/react/dist/pure.js:198:26)
      at render (node_modules/@testing-library/react/dist/pure.js:300:10)
      at visitAdmin (src/tests/ProtectedRoute.test.jsx:7:9)
      at visitAdmin (src/tests/ProtectedRoute.test.jsx:26:3)

  console.warn
    ⚠️ React Router Future Flag Warning: Relative route resolution within Splat routes is changing in v7. You can use the `v7_relativeSplatPath` future flag to opt-in early. For more information, see https://reactrouter.com/v6/upgrading/future#v7_relativesplatpath.

       5 |
       6 | const visitAdmin = (user) =>
    >  7 |   render(
         |         ^
       8 |     <AuthContext.Provider value={{ user, loading: false }}>
       9 |       <MemoryRouter initialEntries={['/admin']}>
      10 |         <Routes>

      at warn (node_modules/react-router/lib/deprecations.ts:9:13)
      at warnOnce (node_modules/react-router/lib/deprecations.ts:14:3)
      at logDeprecation (node_modules/react-router/lib/deprecations.ts:37:5)
      at logV6DeprecationWarnings (node_modules/react-router/lib/components.tsx:257:25)
      at commitHookEffectListMount (node_modules/react-dom/cjs/react-dom.development.js:23189:26)
      at commitPassiveMountOnFiber (node_modules/react-dom/cjs/react-dom.development.js:24970:11)
      at commitPassiveMountEffects_complete (node_modules/react-dom/cjs/react-dom.development.js:24930:9)
      at commitPassiveMountEffects_begin (node_modules/react-dom/cjs/react-dom.development.js:24917:7)
      at commitPassiveMountEffects (node_modules/react-dom/cjs/react-dom.development.js:24905:3)
      at flushPassiveEffectsImpl (node_modules/react-dom/cjs/react-dom.development.js:27078:3)
      at flushPassiveEffects (node_modules/react-dom/cjs/react-dom.development.js:27023:14)
      at node_modules/react-dom/cjs/react-dom.development.js:26808:9
      at flushActQueue (node_modules/react/cjs/react.development.js:2667:24)
      at act (node_modules/react/cjs/react.development.js:2582:11)
      at node_modules/@testing-library/react/dist/act-compat.js:46:25
      at renderRoot (node_modules/@testing-library/react/dist/pure.js:198:26)
      at render (node_modules/@testing-library/react/dist/pure.js:300:10)
      at visitAdmin (src/tests/ProtectedRoute.test.jsx:7:9)
      at visitAdmin (src/tests/ProtectedRoute.test.jsx:26:3)

PASS src/tests/ProtectedRoute.test.jsx
  ✓ sends a visitor to the login page (29 ms)
  ✓ sends a normal user home (3 ms)
  ✓ sends an admin to the admin area (9 ms)

Test Suites: 4 passed, 4 total
Tests:       17 passed, 17 total
Snapshots:   0 total
Time:        1.425 s, estimated 2 s
Ran all test suites.
```

## End-to-end user journeys (Playwright, docs/e2e-journeys.js)

```
Journey 1 passed
Journey 2 passed
Journey 3 passed
Journey 4 passed
mobile horizontal overflow px: 0
page errors: []
```

## Recorded failing run for the concurrency tests

Against the first booking implementation (commit "test: add concurrent booking tests"):

```
    ✕ two buyers cannot both take the last 2 seats (226 ms)
    ✕ ten buyers for 5 seats produce exactly 5 bookings (175 ms)
    - Expected  - 1
    + Received  + 1
    -   409,
    +   500,
    - Expected  - 5
    + Received  + 5
    -   409,
    -   409,
    -   409,
    -   409,
    -   409,
    +   500,
    +   500,
    +   500,
    +   500,
    +   500,
Tests:       2 failed, 2 total
```
