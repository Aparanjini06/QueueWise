# QueueWise development log

This development log documents the AI-assisted development of QueueWise, including architecture planning, MERN foundation setup, database design, dependency security, authentication, queue management, and application testing. It distinguishes AI-assisted implementation from independent developer contributions and verification.

## Architecture planning

QueueWise was planned as a MERN application with a Vite/React frontend and a Node.js/Express backend connected to MongoDB through Mongoose. The initial backend uses feature-oriented modules, environment-based configuration, and a health endpoint. Patient registration, queue operations, authentication, and dashboards were deliberately left for later; no clinic features were added during this setup.

## MERN foundation and npm installation debugging

The project was initialized with separate `client/` and `server/` folders. The client contains the Vite React entry point and starter screen. The server separates Express app setup, startup, Mongoose connection configuration, and the health route/controller. `.env.example`, ignore rules, and root setup instructions were added.

The first attempted frontend install, `npm --prefix client install`, failed because npm looked for `package.json` in the repository root. The user then installed dependencies from inside the client and server directories. The README was updated to use that per-folder workflow.

**Automated checks:** The coding session later ran `npm ls --depth=0` in each project; both dependency trees resolved. The client production build transformed 27 modules and completed successfully. These checks are separate from the user's earlier manual build report.

## MongoDB dependency security review and upgrade

The initial backend lockfile resolved Mongoose 8.24.13 and MongoDB Node.js driver 6.20.0. The Security Reviewer identified a critical MongoDB driver advisory fixed in driver 7.8.0 and a separate conditional driver advisory fixed in 6.22.0. The review also checked a Mongoose `countDocuments()` advisory and found the locked Mongoose 8.24.13 version outside its affected 8.x range. The initial user-reported summary described two critical driver findings; the advisory details reviewed did not fully match that severity summary, so the actual post-upgrade audit result was used for final verification.

Mongoose 9.13.4 requires Node.js `>=20.19.0`, compatible with the user's Node.js 22.15.0. The current backend uses `mongoose.connect(uri)` and `mongoose.connection.readyState`; no migration-sensitive callback, middleware, or update-pipeline use was found. Mongoose was upgraded without `npm audit fix --force`.

**Automated checks:** `npm install mongoose@9.13.4` completed successfully; `node --version` returned `v22.15.0`; `npm audit` reported zero vulnerabilities; and `npm ls mongoose mongodb --all` resolved Mongoose 9.13.4 with MongoDB driver 7.9.1.

## Verification results

**User's independent verification:** The user confirmed the backend starts, MongoDB connects, `GET /api/v1/health` returns `status: ok` and `database: connected`, and the backend audit reports zero vulnerabilities. The user had also previously confirmed the frontend build and frontend audit reported zero vulnerabilities.

**Coding-session verification:** The coding session verified dependency resolution and the client production build as described above. Its request to `http://localhost:5000/api/v1/health` failed with “Unable to connect to the remote server” because the backend was not reachable from that session. This is recorded as a session connectivity limitation, not as evidence that the user's local backend or health endpoint is failing; the user's independent endpoint check succeeded.

## Outcome

The backend dependency now resolves to Mongoose 9.13.4 and MongoDB driver 7.9.1, and the post-upgrade audit reports zero vulnerabilities. The user's independent runtime checks confirm MongoDB connectivity, backend startup, and the health endpoint. No application features beyond the MERN foundation were implemented.

## Phase 2 model-test debugging and verification

The user reported that the first model-test run had 9 of 11 tests passing. The two failures expected Mongoose to include `background: true` in schema index options, although the installed Mongoose version returns only the explicitly configured `unique: true`. The tests were corrected to assert the index field definitions and uniqueness requirement without depending on an implicit option. All test uses of deprecated `validateSync()` were replaced with asynchronous `validate()` assertions.

The first isolated MongoDB integration run passed duplicate-token enforcement but exposed a counter-upsert issue: Mongoose invoked the service-date default with query context, which the date helper rejected as an invalid `Date`. The `QueueTicket` and `DailyCounter` schema defaults now wrap the helper in a zero-argument function so Mongoose context cannot be mistaken for an instant.

**Automated verification:** `npm test` passed all 11 model unit tests with zero failures and no deprecation warnings. The integration database guard was inspected before execution: it requires the database name `queuewise_test`, does not drop the database, and cleans only test-date queue/counter records and patient IDs created by the suite. `npm run test:integration` then passed both checks: concurrent first-upsert allocations returned distinct sequential tokens, and duplicate tokens were rejected on the same service date while the same number was allowed on another date. `npm ls mongoose --depth=0` confirmed Mongoose 9.13.4.

**User verification:** The user independently reported running the original model suite with Node.js 22.15.0 and Mongoose 9.13.4, identifying the two index-option failures and the `validateSync()` deprecation warnings. Automated verification after the fixes supersedes that initial 9/11 result.

## Phase 3 staff authentication and authorization

Phase 3 adds `POST /api/v1/auth/login` and `GET /api/v1/auth/me` within the modular Express API. Passwords are checked with bcryptjs (cost 12), unknown-email requests use a dummy hash comparison, and inactive accounts receive the same generic login denial as invalid credentials. Signed HS256 JWTs contain the staff ID as their subject and use a fixed issuer/audience; configuration requires a 32-byte `JWT_SECRET` and a validated expiry no longer than one hour. Protected requests reload the staff record so current active status and role changes take effect immediately. Response DTOs omit password hashes. Request validation, centralized JSON errors, a 16 KB body limit, and IP/account login limits were added.

The admin initialization command, `npm run init-admin`, reads the `ADMIN_*` environment values, creates an active admin only when the normalized email is unused, and hashes its password. Re-running it for an existing active admin does not change the password; a conflicting or inactive account fails instead of being promoted. There is no public admin-registration route. Role middleware is ready for future protected application routes; patient registration, queue APIs, and frontend pages remain out of scope. The in-memory rate limiter is for the initial single-instance setup; multiple API instances require a shared store.

**Dependency security:** The first `npm install` after adding auth dependencies reported one high-severity Zod advisory affecting versions below 4.6.6. Zod was upgraded to 4.6.7 directly, without `npm audit fix --force`; the existing schema and error-handler APIs remained compatible. The final `npm audit` reported zero vulnerabilities. The resolved versions were bcryptjs 3.0.3, express-rate-limit 7.5.1, jsonwebtoken 9.0.3, Zod 4.6.7, Mongoose 9.13.4, and MongoDB driver 7.9.1.

**Automated verification:** `npm test` passed all 11 existing model tests. `npm run test:integration`, with `MONGODB_TEST_URI` set to `mongodb://127.0.0.1:27017/queuewise_test`, passed all 11 integration tests: nine auth/bootstrap cases and both existing queue-counter cases. Coverage includes successful login and `/me`, hidden hashes, generic invalid-credential responses, inactive accounts, missing/malformed/tampered/expired tokens, live role enforcement, request validation, no public registration, idempotent and concurrent admin initialization, conflicting-account protection, and rate limiting. The integration suite checks the exact test database name and deletes only records created by its tests.

The API also started against the isolated test database and logged successful MongoDB connection and listening status. A same-process HTTP check against the actual Express app returned `GET /api/v1/health` with HTTP 200 and `{"status":"ok","database":"connected"}`, and returned HTTP 401 for `/api/v1/auth/me` without a bearer token. Attempts from a separate PowerShell session to reach that temporary listener were refused or timed out, so the loopback HTTP result is specifically the same-process check.

**User's independent Phase 3 verification:** The user later confirmed backend startup and MongoDB connectivity, health-check success, JWT secret configuration, successful admin bootstrap and bcrypt hash inspection, successful Postman login/token issuance, and `/api/v1/auth/me` returning the correct admin profile without a password hash. These are user-reported checks, separate from the coding-session tests above.

**Security review follow-up:** The read-only Security Reviewer found the password handling, JWT verification, current-account/role checks, generic login errors, lack of public admin registration, and request body limit sound. It flagged four operational risks: the 32-byte JWT secret check cannot distinguish random values from guessable passphrases; a reverse proxy can make unrelated clients share one IP limit unless only the known proxy hops are trusted; account-keyed throttling can be abused to temporarily block a known email; and the in-memory limit is per process. The README already calls for a random JWT secret and documents that multi-instance deployments need a shared rate-limit store. The proxy topology and account-throttling policy are deployment decisions, so this review did not change those behaviors. The reviewer independently observed Zod 4.6.7 in the manifest, lockfile, and installed tree, consistent with the final zero-vulnerability audit.

## Phase 4 patient registration, queue management, and dashboard APIs

Public registration validates patient name, age, and normalized phone data, derives the service date once in `Asia/Kolkata`, and allocates its token with the existing atomic `DailyCounter` increment. Each registration returns a random 32-byte URL-safe tracking ID, while the database stores only its SHA-256 hash. The tracking endpoint returns token/status/position/estimate only; it does not return patient name, age, phone, or database IDs. Failed ticket persistence triggers compensation to remove the newly created patient where possible; the counter is not decremented, so token gaps are deliberate and not reused.

The configurable `AVERAGE_CONSULTATION_MINUTES` defaults to 10 and must be a positive integer. Queue position is 1-based among waiting tickets; estimated wait counts earlier waiting tickets plus one duration slot if a consultation is already active. The first waiting ticket with no active consultation therefore has a 0-minute estimate. Non-waiting tickets have null queue position and estimate. Authenticated queue endpoints return today's tickets sorted by token, call the earliest waiting ticket, and permit completion or skip only from `called`. A partial unique index enforces at most one active called ticket per service date, including concurrent call requests. Dashboard totals are scoped to today's Kolkata service date.

The Postman collection covers health, login, patient registration/tracking, today's queue, call/complete/skip, and dashboard stats. Both admin and receptionist roles use the staff APIs. The existing counter integration fixtures now use a non-current service date and delete only their own ticket IDs to avoid conflicts with today's API-level tests.

**Automated verification:** `npm test` passed all 11 model tests. `MONGODB_TEST_URI=mongodb://127.0.0.1:27017/queuewise_test npm run test:integration` passed all 19 auth, registration, tracking, queue operation, dashboard, and counter integration tests. Coverage includes sequential daily tokens, validation, private tracking output, active-call ETA, staff authorization, concurrent call-next, empty queue, invalid transitions, status totals, compensation after an injected ticket-persistence failure, and the configured-duration default/override. The Postman collection JSON parse check printed `Valid Postman collection JSON`. Integration fixtures are restricted to `queuewise_test`; the suite does not drop the database or decrement daily counters.


## Phase 4 – Independent Manual Verification

After backend implementation, I independently tested the application using Postman, MongoDB Compass, and the local development environment.

The following functionality was verified:

- Backend startup and MongoDB connectivity.
- Administrator initialization and staff authentication.
- JWT token generation and authenticated API requests.
- Patient registration and sequential daily token generation.
- Queue position and estimated waiting time calculation.
- Calling the next waiting patient.
- Completing and skipping consultations.
- Empty queue conflict handling.
- Dashboard statistics.
- Invalid ticket ID handling.

During API testing, I encountered a validation error when using the public tracking ID instead of the internal MongoDB ticket ID for a consultation operation. I identified the difference between these identifiers and corrected the request.

## Code0-Assisted Development Summary

| Activity | AI Assistance | Independent Contribution |
|---|---|---|
| Architecture planning | Suggested modular MERN architecture and implementation sequence | Selected the project idea, defined requirements, and reviewed the architecture |
| Foundation setup | Assisted with React, Express, and MongoDB configuration | Installed dependencies and verified local application startup |
| Security and dependency debugging | Identified dependency issues and suggested compatible upgrades | Executed security audits and verified the application after upgrades |
| Authentication | Assisted with JWT authentication, authorization, and administrator initialization | Configured environment variables, initialized the administrator, and tested authentication |
| Queue management | Assisted with token generation, queue operations, and dashboard APIs | Tested API requests, database records, queue transitions, and error responses |

## Phase 5 – Code0 Usage Limitation and Frontend Development

Code0 was used during the initial architecture, foundation, database, authentication, and backend development phases.

During the frontend development phase, the Code0 monthly organization usage allowance was exhausted. Claude was subsequently used to assist with React frontend implementation and user interface improvements.

The existing backend architecture and API contracts were retained during frontend integration.

Frontend development activities are documented separately in `frontend-development-log.md`.

## Phase 6 – Final Application Verification

After integrating the frontend and backend, I independently performed the following checks:

- Patient registration and digital token confirmation.
- Live queue status tracking.
- Staff login and dashboard functionality.
- Queue management operations.
- Responsive interface verification.
- Frontend production build.
- Backend automated testing.
- Frontend and backend dependency security audits.

The frontend production build completed successfully, and both dependency audits reported zero known vulnerabilities at the time of testing.

## Developer Reflection

This project helped me understand how AI-assisted development can support software architecture, implementation, debugging, security improvements, and testing.

My responsibilities included defining requirements, guiding implementation, configuring the development environment, integrating application components, identifying issues during testing, and validating application behavior.

Rather than relying solely on AI-generated output, I used local execution, Postman, MongoDB Compass, automated tests, and manual application testing to verify the implementation.