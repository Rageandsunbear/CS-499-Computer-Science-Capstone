# CS 499 Milestone Two - Enhancements to Travlr Getaways

Original code: `../original/travlr`. Enhanced code: `../enhanced/travlr`.

| Area | Before | After |
|---|---|---|
| Registration | Public endpoint returned a token that authorized trip changes | Requires an existing staff JWT; `create-admin` script bootstraps the first account |
| Descriptions | Printed unescaped on the public page (stored XSS) | Allow-list sanitizing on write and before render |
| Passwords | PBKDF2, 1,000 rounds, `===` compare | scrypt, constant-time compare, automatic upgrade of old hashes |
| Login | Distinct "username"/"password" messages; object values reached the query | One generic message; string-type check; `sanitizeFilter`; rate limit; timing equalizer |
| Secrets/config | Secret file bundled in zip; no startup checks; hard-coded URLs | `.env.example`, fail-fast validated config, URLs from config/environment |
| Error handling | No try/catch on reads, undefined `err`, wrong status codes, raw Mongoose errors returned | `asyncHandler`, `HttpError`, central JSON error middleware, correct 200/201/400/401/404/409/500 |
| Structure | Logic in controllers, duplicated field lists | controllers -> services -> models, validation middleware |
| Data integrity | Duplicate trip codes possible; code editable on PUT | Unique index, 409 on duplicate, code immutable |
| DB lifecycle | Callback-style shutdown that no longer works; connects on import | Promise-based connect/disconnect, graceful shutdown, fail if DB unreachable |
| Angular | Hard-coded API URL, `localStorage` hand-off, no guards, `console.log` errors, token sent to any URL | environment files, `/edit-trip/:code`, auth guard, scoped interceptor with 401 handling, user-visible errors |
| Tests | None for API; Angular specs were scaffolds (one asserted text that did not exist) | 45 API tests, 37 Angular tests |
| Cleanup | Duplicate pages, server source and package files in the public folder, dead sample data | Removed |
