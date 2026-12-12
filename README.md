# Event Ticket Booking System (TicketHub)

A full-stack event ticket booking application built for the Incubyte Software Craftsperson assessment. Users can browse and search upcoming events and book or cancel tickets. Admins can create, edit and delete events and add seats. The project was built test-first (TDD), with a red commit before each green commit.

## Tech stack

**Backend:** Python 3.12, FastAPI, SQLAlchemy 2, PostgreSQL, bcrypt, PyJWT, pytest

**Frontend:** React, Vite, Tailwind CSS, React Router, Axios, Vitest and React Testing Library

## Features

**For users**
- Register and log in (JWT authentication). Registration never creates admins.
- Browse upcoming events and search by name, venue, category, price range and date range.
- Book a chosen number of tickets. Booking is disabled for sold-out events and events that have started.
- View "My Bookings" with the price paid per ticket at booking time, the total and the status.
- Cancel a confirmed booking of an upcoming event. Seats go back to the event.

**For admins**
- Create, edit and delete events. An event with bookings cannot be deleted, and the error names the event.
- Add seats to an event.
- The admin account is created only by a seed script from environment variables.

**Correctness rules**
- Booking and cancelling lock the event row (`SELECT ... FOR UPDATE`), so seats are never oversold.
- Duplicate event codes, not enough seats, started events and double cancellations return `409`.
- Another user's booking returns `404`. A missing token returns `401`. A non-admin on an admin route returns `403`.

## Screenshots

| | |
|---|---|
| ![Login](screenshots/01-login.png) | ![Register](screenshots/02-register.png) |
| ![Events](screenshots/03-events.png) | ![Search](screenshots/04-events-search.png) |
| ![Booking success](screenshots/05-booking-success.png) | ![My bookings](screenshots/06-my-bookings.png) |
| ![Admin dashboard](screenshots/07-admin.png) | ![Delete blocked](screenshots/08-admin-delete-error.png) |

## Project structure

- `backend/app/` - api, core, database, dependencies, models, schemas, services
- `backend/tests/` - pytest suite
- `backend/seed_admin.py` - creates the admin from `.env`
- `backend/seed_events.py` - adds demo events (safe to run twice)
- `frontend/src/` - components, context, pages, routes, services, utils, test
- `screenshots/` - images used in this README
- `prompts/` - AI chat history (see "My AI Usage")

## Setup

### Prerequisites

- Python 3.12
- Node.js and npm
- PostgreSQL

### 1. Database

Create a user and two databases: one for the app and one for the tests. Open `psql` as a superuser and run (use your own password):

    CREATE USER ticket_user WITH PASSWORD 'YOUR_PASSWORD';
    CREATE DATABASE ticketbooking OWNER ticket_user;
    CREATE DATABASE ticketbooking_test OWNER ticket_user;

**Important:** the test suite drops and recreates every table in the *test* database for each test. Never point `TEST_DATABASE_URL` at your real database.

Tables are created automatically with `create_all` when the API or a seed script starts. Alembic migrations are not used.

### 2. Backend

From the `backend` folder:

    python -m venv venv
    .\venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    Copy-Item .env.example .env

On macOS or Linux, activate with `source venv/bin/activate` and copy with `cp .env.example .env`.

Edit `.env` and set real values. Never commit this file.

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | Connection string for the app database |
| `TEST_DATABASE_URL` | Connection string for the separate test database |
| `JWT_SECRET_KEY` | Long random string used to sign tokens |
| `JWT_ALGORITHM` | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token lifetime in minutes |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used only by `seed_admin.py` to create the admin |
| `CORS_ORIGINS` | Allowed frontend origin (`http://localhost:5173`) |

A secret can be generated with:

    python -c "import secrets; print(secrets.token_urlsafe(48))"

Create the admin and (optionally) the demo events, then start the API:

    python seed_admin.py
    python seed_events.py
    uvicorn app.main:app --reload

The API runs at http://127.0.0.1:8000 and the interactive docs are at http://127.0.0.1:8000/docs. `seed_events.py` adds 8 upcoming demo events and skips any that already exist, so it is safe to run twice.

### 3. Frontend

From the `frontend` folder:

    npm install
    npm run dev

Open http://localhost:5173 (use `localhost`, not `127.0.0.1`, because the backend allows only that origin). The frontend calls `http://127.0.0.1:8000` by default. To use another API address, set `VITE_API_URL` in a `frontend/.env` file.

### 4. Run the tests

    cd backend
    pytest

    cd frontend
    npx vitest run

## Test report

Both suites were run on Windows 11 (PowerShell) on 12 Dec 2026, and the output below is copied from those runs.

### Backend (pytest)

    (venv) PS E:\event-ticket-booking\backend> pytest -q
    ...................................................................................................              [100%]
    ================================================== warnings summary ===================================================
    venv\Lib\site-packages\fastapi\testclient.py:1
      StarletteDeprecationWarning: Using `httpx` with `starlette.testclient` is deprecated; install `httpx2` instead.

    99 passed, 1 warning in 38.37s

The warning comes from a library (the Starlette test client), not from this project's code.

### Frontend (Vitest)

    RUN  v5.1.2 E:/event-ticket-booking/frontend

     src/components/Navbar.test.jsx (5 tests)
     src/pages/AdminPage.deleteMessage.test.jsx (1 test)
     src/pages/MyBookingsPage.test.jsx (6 tests)
     src/pages/EventsPage.test.jsx (7 tests)
     src/pages/LoginPage.test.jsx (4 tests)
     src/utils/formatPrice.test.js (4 tests)
     src/routes/ProtectedRoute.test.jsx (5 tests)
     src/pages/RegisterPage.test.jsx (5 tests)
     src/pages/AdminPage.test.jsx (8 tests)

     Test Files  9 passed (9)
          Tests  45 passed (45)

The backend tests use a separate PostgreSQL test database. The frontend tests mock the API client.

## API overview

All routes are under `/api`. Protected routes need the header `Authorization: Bearer <token>`. Prices are returned as JSON strings (decimal values). Full interactive documentation is available at `/docs` while the API is running.

| Method and path | Who | Purpose |
|---|---|---|
| `POST /api/auth/register` | public | Create a normal user (never an admin) |
| `POST /api/auth/login` | public | Get a JWT access token |
| `GET /api/auth/me` | logged in | Current user |
| `GET /api/events` | logged in | List upcoming events |
| `GET /api/events/search` | logged in | Filter by `name`, `venue`, `category`, `min_price`, `max_price`, `date_from`, `date_to` |
| `POST /api/events` | admin | Create an event |
| `PUT /api/events/{id}` | admin | Edit an event (seat counts are not editable here) |
| `DELETE /api/events/{id}` | admin | Delete an event that has no bookings |
| `POST /api/events/{id}/add-seats` | admin | Body `{"seats": n}` adds total and available seats |
| `POST /api/events/{id}/book` | logged in | Body `{"tickets": n}` books tickets |
| `GET /api/bookings/me` | logged in | Own bookings with the event, newest first |
| `POST /api/bookings/{id}/cancel` | logged in | Cancel own confirmed booking |

Status codes: `401` no token, `403` not an admin, `404` not found (including another user's booking), `409` conflict (duplicate event code, not enough seats, event started, already cancelled, event has bookings), `422` invalid input.

## Limitations

- The app is not deployed. It runs locally only.
- Database tables are created with `create_all`. Alembic migrations are not used.
- The Admin page lists upcoming events only, because it uses `GET /api/events`. Events that have already started do not appear there.
- Deleting an event has no confirmation dialog.
- List endpoints return all results. There is no pagination.
- Event start times are stored in one timezone-aware column and shown in the browser's local time.
- CORS allows only `http://localhost:5173`. Another frontend address needs a change in `.env`.
- The frontend tests mock the API. The full flow against the real API was checked by hand, not by automated end-to-end tests.
- Routing in `App.jsx` has no automated test.

## How TDD was applied

Each feature has a RED commit (failing tests) followed by a GREEN commit (the code that makes them pass). `git log --oneline` shows the pairs.

Honest exceptions:

- **Concurrency test.** The test with 10 threads and 3 seats was added after the booking code was written, not RED-first. It was checked in both directions: without the row lock it failed (`assert 10 == 3`), and with `SELECT ... FOR UPDATE` it passes.
- **Routing and wiring.** Switching `/bookings` and `/admin` from placeholders to the real pages was done in `fix:` commits without a failing test first. There is no App-level routing test.
- **Styling.** The visual polish (Navbar, Events cards, Login and Register layout, banners, backgrounds, page title) was committed as `style:` commits. No behavior changed, and the existing tests guarded each step.
- **`formatPrice` page changes.** The helper itself was built RED then GREEN. Switching the three pages to use it was a `refactor:` commit guarded by the existing tests.
- **Delete message.** The test for naming the event in the delete error was seen failing, then the page was changed. The RED and GREEN commits were made afterwards, in that order, while the GREEN code already existed in the working tree.
- **A test typo hidden by RED.** In `AdminPage.test.jsx`, one assertion was written as `.BeInTheDocument()` instead of `.toBeInTheDocument()`. The RED run could not show it because the file failed earlier on a missing import. It surfaced when the page existed, and it was fixed in the GREEN commit.

# My AI Usage

## Tools used

- Claude (Anthropic) was used as a coding mentor and pair programmer across two chat sessions on two Claude accounts, because the first account reached its message limit. The full, unedited chat history is in the `prompts/` folder.
- Note: every commit carries the trailer Co-authored-by: Claude <AI@users.noreply.github.com>, the format required by the assessment. GitHub links that email to an unrelated account named "ai", so it appears in the Contributors list. It is not a person who worked on this project.
- No other AI tools were used.

## How I used it

I worked in small steps. Claude proposed one step at a time (a failing test, then the code, then the commit command), and I ran every command myself in PowerShell on my machine and pasted the output back. Claude wrote most of the first drafts of the code and tests. I ran them, read the failures, committed, and made decisions about the design and the look of the app.

## How I verified the work

- I ran both test suites myself and pasted the real output (99 backend tests, 45 frontend tests).
- I kept RED and GREEN commits separate so the history shows tests failing first.
- I checked the running app by hand against the real API: register, login, booking, cancelling, seats returning, sold-out state, duplicate codes, deleting with and without bookings, search filters, and the non-admin redirect.
- The concurrency test was proven by removing the lock and watching it fail.
- Secrets stay out of git: `.env` is ignored and only `.env.example` with placeholders is tracked.

## What I learned

- Writing the failing test first showed me exactly what the code had to do and caught mistakes early. Locking the event row with SELECT ... FOR UPDATE stopped two requests from taking the last seats at the same time, and I saw the concurrency test fail without it. Saving the price on each booking means a later price change does not alter what a customer paid.

## Mistakes found

- Claude suggested building pages that were already built, because it worked from an out-of-date notes file instead of checking the repository. I caught it by reading `git log`, and we corrected course.
- A test Claude wrote contained a typo (`.BeInTheDocument`). A real test run found it, and it was fixed.
- A PowerShell commit command Claude gave failed to parse because of an escaped quote and angle brackets. Nothing was committed, and the command was rewritten with single quotes.
- A README command Claude gave was cut off by a code fence inside the chat message, so only half of it could be copied. It was rerun in full.
- Claude repeatedly predicted test results before they were run. I pasted the real outputs, and only those are in this README.

## Reflection on how AI affected my workflow

- AI made me faster at the repetitive parts: first drafts of tests, components and commit commands. Working one small step at a time kept each change easy to check.
- It did not remove the need to verify. Claude was wrong several times (see "Mistakes found"), and the real test runs and the git history caught those errors, not the AI.
- Reading failing test output myself taught me more than copying code would have. The concurrency test failing without the row lock made the reason for locking clear.
- I would use AI the same way again, with one change: check the repository state before trusting any plan, instead of relying on notes that may be out of date.
