# QueueWise development log

This log records the foundation setup and MongoDB dependency security work. It distinguishes commands and checks run by the coding session from verification performed independently by the user.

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
