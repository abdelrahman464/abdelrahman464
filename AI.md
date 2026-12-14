# How AI assistance was used

A Cursor cloud agent implemented this repository from the written task: a React and TypeScript sign-up, sign-in, and welcome page, and a NestJS API with MongoDB, one protected endpoint, tests, logging, and basic CI.

The useful part of that pass was the boring structure. Modules, DTOs, the password rules, the cookie session, and the test list came out of the spec in one pass, and the field rules were then locked with tests on both sides so the form and the API stay on the same sentences.

Several of the first choices were wrong once they were run.

**NestJS 12 could not be tested on Node 22.** The current Nest packages are ESM-only. Jest on Node 22 refuses to load them. The API is pinned to Nest 11, which is CommonJS, so `npm test`, the Node 22 image, and a typical Jenkins agent all run the same code.

**Mongoose 8 was the wrong database driver.** Its MongoDB driver is in the range affected by the SRV-redirect and reply-mixing advisories. This app is specifically meant to use a `mongodb+srv` URI, so that advisory is in scope. The API uses Mongoose 9.13 with the driver pinned to 7.10.0. `npm audit --omit=dev` reports no production advisories. Docker Compose uses MongoDB 8.0, which that driver can handshake.

**Jest cannot run the end-to-end suite against that driver.** A plain Node process connects. The same connection, under Jest, fails with `ClientMetadataMissingField` because Jest's module sandbox breaks the driver's BSON metadata. Unit tests stay on Jest. The HTTP suite runs with Node's test runner and `ts-node`, which keeps decorator metadata and a real handshake. The suite starts an in-memory MongoDB and refuses a `mongodb.net` URI.

**Environment variables are read when `AppModule` is imported, not when the server listens.** `@nestjs/config` snapshots `process.env` inside `forRoot` as soon as the file is evaluated. The end-to-end test therefore imports `AppModule` only after `MONGODB_URI` points at the in-memory server, and tests set `NODE_ENV=test` so a developer `.env` is ignored.

**The session is not a token in JSON or localStorage.** The service still returns a token so it can be tested without HTTP, but the controller puts it only in an httpOnly cookie and the JSON body is just the user. Logout clears that cookie. A bearer token copied from the cookie still works for Swagger and other clients. `COOKIE_SECURE` is its own setting. Binding it to `NODE_ENV=production` would silently drop the cookie on the HTTP Compose stack.

**Helmet's content security policy is disabled.** Swagger UI needs inline scripts, and a strict policy blanks the docs page. The other Helmet headers stay. HSTS is off unless cookies are marked secure, so a local HTTP port is not pinned by the browser.

Sign-in of an unknown email still runs a bcrypt compare against a dummy hash, so the response time is closer to a wrong password. Duplicate emails are rejected in the service and again if two requests hit the unique index together. Validation strips unknown fields and rejects them, which is what stops a client from sending `passwordHash` on sign-up.
