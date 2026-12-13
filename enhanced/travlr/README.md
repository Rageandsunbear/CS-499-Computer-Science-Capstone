# Travlr Getaways

Full-stack MEAN application for a travel agency (CS 465, enhanced for CS 499).

| Part | Folder | Description |
|---|---|---|
| Public website | `app_server/` | Express + Handlebars pages; the Travel page renders trips fetched from the API |
| REST API | `app_api/` | Express + Mongoose + JWT; trips CRUD and staff login |
| Admin app | `app_admin/` | Angular single-page app for staff to sign in and add or edit trips |

## Architecture

```
Browser ──> app_server (HTML pages) ──fetch──> app_api (/api) ──> MongoDB
Browser ──> app_admin (Angular, :4200) ──HTTP + JWT──> app_api (/api)

app_api/
  config/       env.js (validated settings), passport.js
  middleware/   auth (JWT), validate, rateLimit, cors, errorHandler
  controllers/  thin HTTP handlers
  services/     tripService (data access + business rules)
  models/       Mongoose schemas, db connection, seed script
  utils/        HttpError, asyncHandler, sanitize
```

## Setup

Requires Node 18+ and MongoDB.

```bash
cp .env.example .env        # then set JWT_SECRET (instructions inside the file)
npm install
npm run seed                # loads sample trips (refuses to run when NODE_ENV=production)
npm run create-admin        # prompts for name, email and a 12+ character password
npm start                   # http://localhost:3000

cd app_admin && npm install && npm start   # http://localhost:4200
```

The server exits at startup if `JWT_SECRET` is missing or shorter than 32 characters, or if MongoDB cannot be reached.

## API

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/api/login` | none (10 attempts / 15 min / IP) | `{email, password}` -> `{token}` |
| POST | `/api/register` | JWT | An existing staff member creates another account (12+ char password) |
| GET | `/api/trips` | none | List trips |
| GET | `/api/trips/:tripCode` | none | One trip, or 404 |
| POST | `/api/trips` | JWT | Create; 400 with per-field errors, 409 if the code exists |
| PUT | `/api/trips/:tripCode` | JWT | Update; the code in the body must match the URL |

Errors are always JSON: `{ "message": "...", "errors": { "field": "..." } }`.

## Tests

```bash
npm test                    # API: validation, auth, error handling, password hashing, rendering
cd app_admin && npm test    # Angular: services, interceptor, guard, components
```

## Security notes

- Passwords: scrypt with per-user salts and constant-time comparison. Accounts created with the old PBKDF2 hash still work and are upgraded automatically at next login.
- Public self-registration is disabled; accounts come from `npm run create-admin` or an authenticated `/api/register` call.
- Trip descriptions are sanitized to a small allow-list of formatting tags on write and again before rendering.
- `helmet` headers, login rate limiting, a 10 KB JSON limit, `sanitizeFilter`, and string-type checks on login guard against common attacks.
- The JWT lives in `localStorage`, which is readable by any script that runs on the page. That trade-off is acceptable here because descriptions are sanitized and Angular escapes output, but an `HttpOnly` cookie is the stronger design if the app grows.
- `npm audit` currently reports one moderate advisory in `hbs` with no upstream fix; it does not affect this app's use of developer-written templates.

## Upgrading an existing database

`code` now has a unique index. If your trips collection contains duplicate codes, MongoDB cannot build it: remove the duplicates (or run `npm run seed` on a development database) first. Never commit your `.env`.
