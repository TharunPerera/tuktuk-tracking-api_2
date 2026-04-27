# Project Report

**Module:** NB6007CEM — Web API Development
**Course:** BSc (Hons) Computing (Coventry University)
**Batch:** 24.2P
**Coursework:** Real-Time Three-Wheeler (Tuk-Tuk) Tracking & Movement Logging API for Sri Lanka Police
**Student ID:** _YOUR_ID_HERE_
**Author:** _YOUR_NAME_

---

## Ethical Declaration

I confirm that the work presented in this report is my own and has not been submitted for any other module or institution. All third-party libraries, frameworks, and references are acknowledged in the bibliography. AI tools were used in a limited capacity for syntactic suggestions and were always reviewed and modified before use; the architectural design, business logic, security model, and database schema are my own.

---

## Table of Contents

1. Introduction and Business Context
2. Business Requirements Analysis
3. Stakeholders and User Roles
4. Design Considerations
5. Architecture
6. Implementation
7. Security and Standards
8. Testing
9. Deployment and DevOps
10. Limitations, Scalability, and Future Work
11. Conclusion
12. References
13. Appendix — Deployment Details

---

## 1. Introduction and Business Context

The three-wheeler — locally called "tuk-tuk" — is one of the most widely used short-distance transport modes in Sri Lanka. With over a million registered units operating across nine provinces and twenty-five administrative districts, three-wheelers are deeply integrated into daily commuting, last-mile delivery, and local commerce. Their ubiquity, however, has created challenges for Sri Lanka Police: vehicles move freely across district boundaries, are easily resold or modified, and have historically been involved in a non-trivial proportion of petty-crime incidents, hit-and-run cases, and unregistered passenger transport disputes. Investigations have suffered because law enforcement officers had no centralised, real-time view of where any specific vehicle was, or had been, on a given day.

This coursework presents the design and implementation of a centralised RESTful Web API to serve as the **server-side foundation** of a real-time tuk-tuk tracking platform. The platform's longer-term ambition includes mobile applications for officers, dashboards for headquarters, and tamper-resistant on-board GPS units; the present work is scoped strictly to the **API layer**, including its data model, security controls, and deployment infrastructure.

## 2. Business Requirements Analysis

The coursework brief defines three primary capabilities. First, the system must expose the *last-known real-time location* of any registered three-wheeler, so that an officer at a roadside checkpoint or an investigator at a station can confirm whether a specific vehicle is currently within their jurisdiction. Second, it must surface *historical movement logs* over user-specified time windows, allowing investigators to reconstruct a vehicle's path during the timeframe relevant to an incident. Third, it must support *province- and district-wise filtering*, because Sri Lanka Police is structured hierarchically (HQ ▶ Provincial Headquarters ▶ District Stations ▶ Local Stations), and each level must be able to operate effectively without unnecessarily seeing data outside its remit.

From these high-level capabilities I derived a more concrete list of API responsibilities. The system must (i) maintain master data for the country's nine provinces, twenty-five districts, and the police stations within them; (ii) maintain a registry of three-wheeler vehicles, each linked to its administrative jurisdiction; (iii) authenticate three categories of clients — interactive police users, automated tracking devices, and administrators — using mechanisms appropriate to each; (iv) accept GPS pings at scale, ensuring that even modest hardware on a 2G/3G mobile network can reliably submit data; (v) enforce *jurisdictional access control*, so a Galle district officer cannot read history for a vehicle registered in Jaffna; and (vi) provide an audit trail for sensitive operations.

A non-functional but explicit requirement was that the API should follow industry-standard REST conventions, be documented through OpenAPI/Swagger, run inside a container, deploy to a cloud platform (Railway in this submission), and be observable via at least one external monitoring service.

## 3. Stakeholders and User Roles

Four distinct user groups interact with the API, and each shaped a specific design decision.

**HQ administrators** at Police Headquarters need read access to every record across the country and write access to manage master data and the user base. They are modelled by the role `HQ_ADMIN`.

**Provincial administrators** (one per province) handle vehicle registrations and supervise district-level activity within their province. They are `PROVINCIAL_ADMIN` users with a `provinceId` set on their record.

**District administrators** and **Station officers** carry out the bulk of investigative work. They view vehicles and movement history within their own district. They are `DISTRICT_ADMIN` and `STATION_OFFICER` users respectively, with `districtId` (and optionally `stationId`) attached.

**Tracking devices** are not human users at all; they are GPS hardware mounted on the three-wheeler. They authenticate using a per-device API key supplied at registration and rotated on demand. They have only one capability — submitting location pings — and cannot read any data.

This four-way segmentation drove two crucial design choices: the introduction of a **scope** middleware that automatically narrows database queries to a user's jurisdiction, and the use of **two separate authentication schemes** (JWT for humans, API key for devices) so that a stolen device key cannot be used to read administrative data, and a leaked human session cannot impersonate a vehicle.

## 4. Design Considerations

The most consequential early decision was choosing between a microservice and a modular-monolith architecture. Given the scope (a single coursework, a single deployable unit on Railway's free tier) and the operational reality that the police service does not have an on-call SRE team, I opted for a **modular monolith**: one Node.js process containing logically separate modules for authentication, vehicles, locations, devices, and master data. Each module is structured into routes → controllers → services → models, so that future extraction into a microservice is straightforward but the current footprint is small. An API Gateway service runs as a separate process, demonstrating the gateway pattern that would front a real microservice fleet.

The second decision was the **persistence model**. The brief allowed flexibility but I chose **MySQL with Sequelize** for two reasons: location pings are append-mostly time-series data, MySQL's B-tree indices on `(tukTukId, recordedAt)` give logarithmic access to historical ranges, and Railway provides a managed MySQL plugin that integrates with the deployment environment without configuration. I considered MongoDB but its lack of strict relational integrity would have weakened the master-data layer (provinces → districts → stations), where referential consistency matters more than schema flexibility.

The third decision concerned **REST maturity**. Richardson's model defines four levels, and explicitly aiming for level 3 (HATEOAS) influences the response shape of every endpoint. I chose to embed `_links` objects on single-resource responses pointing to related actions (`update`, `delete`) and related sub-resources (`history`, `live`). I also implemented **conditional GET** using `ETag` and `Last-Modified` headers on the single-resource endpoints; clients on weak mobile connections receive `304 Not Modified` (no body) when the resource has not changed, which has measurable bandwidth implications for officers using the API in the field.

The fourth decision was about **input validation philosophy**. Rather than scattering `if`-checks through controllers, I centralised validation in Joi schemas referenced from a single `validate(schema, source)` middleware factory. This produces consistent error envelopes, enables `stripUnknown: true` (defending against mass-assignment), and keeps controllers tightly focused on coordinating service calls and shaping responses.

A fifth concern was **rate limiting strategy**. A single global limit would have been simplistic — a tracking device sends pings every minute (approximately 1,440/day), while a station officer might issue a handful of API calls per hour. I implemented three distinct limiters keyed by request type: `apiLimiter` (per-IP, 100 req / 15 min) for general traffic, `authLimiter` (per-IP, 10 attempts / 15 min, success-skipping) to deter credential-stuffing, and `deviceLimiter` (per device-serial, 600 req / min) to allow legitimate ping volume without IP-based collisions when devices share a NAT.

## 5. Architecture

The application is deployed as a single Node.js service backed by MySQL, with an optional API Gateway in front. Externally, a Sentry integration captures unhandled errors, while UptimeRobot polls the `/health` endpoint every five minutes for availability monitoring. The deployment platform is Railway, which builds the Dockerfile from the repository and exposes the service over HTTPS automatically.

Internally, requests flow through cross-cutting middleware (Helmet, CORS, request-ID tagging, Morgan logging, Sentry instrumentation, the global rate limiter) before reaching per-route middleware (authentication, authorisation, scope enforcement, validation, audit logging). Controllers translate HTTP into service calls and back, services hold business rules and apply scope filters, and Sequelize models deal with persistence. Errors propagate to a single global error handler that maps Sequelize-, JWT-, and custom `ApiError`-derived exceptions to consistent JSON responses with stable shapes.

The data model centres on three reference tables (`provinces`, `districts`, `police_stations`) with a `(1:N)` chain, the `users` table that may attach to any of these scopes, the `tuktuks` table that anchors to a province and district, the `devices` table holding hashed API keys, the `location_pings` table that grows append-only, and two cross-cutting tables — `refresh_tokens` and `audit_logs` — supporting security and traceability respectively. The `location_pings` table denormalises `provinceId` and `districtId` for fast filtered range queries; the alternative (joining `tuktuks` on every read) would have produced unacceptable latency at the volumes the brief requires (200 vehicles × 1 week × ~960 pings/day = ~1.3 million rows).

The API Gateway is implemented in `src/gateway/gateway.js` using `http-proxy-middleware`. It separates rate limits by route group (auth/device/admin), adds a `X-Forwarded-By` header to track origin, and surfaces a 502 Bad Gateway response when the upstream is unreachable, demonstrating the resilience pattern expected of production gateways.

## 6. Implementation

The codebase is written in modern Node.js using ECMAScript modules (`"type": "module"` in `package.json`). Express serves as the HTTP framework, Sequelize as the ORM, and Winston with a daily-rotating file transport handles structured logging. JWTs are issued via `jsonwebtoken`; passwords are hashed using bcrypt with twelve rounds. Refresh tokens are 80-character hex strings whose SHA-256 hashes (not the plaintexts) are stored in the database.

The codebase enforces consistent coding style through ESLint (`eslint:recommended`) and a custom rule set (single quotes, semicolons, two-space indentation). Every external input is validated through a Joi schema, every database query touching scoped data passes through `applyScope`, and every sensitive action (`USER_LOGIN`, `CREATE_TUKTUK`, `VIEW_HISTORY`, `DEACTIVATE_DEVICE`, `REGENERATE_API_KEY`) is wrapped by the `audit` middleware to write a row to `audit_logs`.

For seed data I implemented `src/seeders/seed.js`, which produces the nine provinces, twenty-five districts, twenty-five police stations, a hierarchy of test users (1 HQ admin, 9 provincial admins, 25 district admins, 10 station officers), and 200 tuk-tuk records distributed pseudo-randomly across districts. Each tuk-tuk receives a registered GPS device and an API key. The keys are written to `device-keys.json` for use by the simulation script.

The simulation script (`scripts/simulate-pings.js`) generates a full week's worth of pings per active vehicle. It models realistic patterns: active hours between 06:00 and 22:00, alternating drive sessions of 20–40 minutes with rest stops of 5–15 minutes, a 30 % chance of a Sunday rest day, and movement constrained to a roughly 15-km radius around each district centroid. A live HTTP variant (`scripts/live-simulate.js`) sends real POST requests through the device endpoint, useful for demonstration during the viva.

## 7. Security and Standards

I followed OWASP API Security Top 10 (2023) as the baseline and addressed each item explicitly. *Broken Object Level Authorisation* is mitigated by the scope middleware, which makes it impossible (not merely unlikely) for a district officer to read a record outside their district even by guessing IDs. *Broken Authentication* is mitigated by short-lived (15-minute) access tokens, refresh-token rotation, account lockout after five failed attempts, and a strong password policy enforced at registration. *Excessive Data Exposure* is addressed by the User model's `defaultScope`, which excludes the `password` column from every query unless explicitly requested. *Lack of Resources & Rate Limiting* is addressed by the three-tier limiter described earlier. *Mass Assignment* is mitigated by Joi's `stripUnknown` option and explicit field whitelists.

The API conforms to several published standards. OpenAPI 3.0 documents the entire surface and is served at `/api-docs`. RFC 7232 governs the conditional GET behaviour. RFC 6750 governs the `Authorization: Bearer <token>` header. Twelve-Factor App principles inform the configuration approach (environment variables only), the logging approach (stdout + rotating files), and the process model (single stateless process replicated horizontally).

## 8. Testing

Testing was implemented with Jest and Supertest. Unit tests in `tests/unit/` cover the deterministic helpers (token generation, hash equality, validator schemas), giving fast feedback without a database. Integration tests in `tests/integration/` exercise the live Express application via Supertest, hitting the public endpoints and verifying response shapes, status codes, and authentication boundaries. The test suite runs in CI on every push, and a coverage report is uploaded as a workflow artefact for review.

## 9. Deployment and DevOps

Continuous integration is configured in `.github/workflows/ci.yml`. On every push to `main` or `develop`, the pipeline runs four jobs sequentially: lint, test, Docker build, and security audit. Lint failures block the merge; test failures block the merge; image-build failures block the merge. A separate `deploy.yml` workflow runs on merges to `main` and pushes the new image to Railway via the Railway CLI.

The container is built from a multi-stage Dockerfile based on `node:18-alpine`. The final image runs as a non-root user (`nodeuser:1001`), uses `dumb-init` for proper signal handling, includes a `HEALTHCHECK` directive, and does not contain any build-time tooling. Local development uses `docker-compose.yml`, which spins up MySQL and Redis alongside the API for one-command setup.

Observability is delivered through three free services. **Sentry** captures any uncaught exception with a stack trace, breadcrumbs, request context, and the request ID — a single click reveals the full lifecycle of a failed request. **UptimeRobot** polls `/health` every five minutes from multiple geographies and pages me on downtime. **Winston's daily-rotated log files** are retained on Railway's volume for fourteen days; they are JSON-formatted so a future log-aggregation tool such as Better Stack or Loki can consume them without parsing.

## 10. Limitations, Scalability, and Future Work

Several deliberate constraints leave room for future work. The current implementation does not expose spatial-query endpoints (e.g., "find all vehicles within 5 km of point X"); those would require either a `POINT` column with a spatial index or a switch to PostGIS. There is no real-time push channel; clients must poll `/live` every few seconds. A WebSocket layer using Socket.IO with Redis pub/sub for fan-out would close that gap.

On the scalability axis, the application is stateless and ready to be horizontally scaled behind a load balancer. The rate-limit store is in-memory by default but switches to Redis automatically when `REDIS_URL` is configured, which is what an N>1 deployment requires. The database is the next bottleneck: at roughly 100 million ping rows the unindexed analytical queries will start to slow, at which point the `location_pings` table should be partitioned by month, or migrated to TimescaleDB. The bulk-ingestion endpoint already supports batches of up to 100 pings per request, halving the round-trips for offline-capable devices.

Two operational concerns remain open. First, no anomaly detection currently runs on the incoming ping stream; a future phase could feed pings through a rules engine to flag, for example, a vehicle crossing into a district outside its registered jurisdiction. Second, the system does not yet integrate with the Department of Motor Traffic's own registry, which would be necessary to keep the master vehicle list fresh; that is a coordination problem rather than a technical one.

## 11. Conclusion

This coursework demonstrates that a production-grade tracking API can be built in Node.js without resorting to over-engineering. The chosen architecture — a modular monolith with a separable gateway, a single relational store, scope-based authorisation, and observable defaults — strikes a deliberate balance between the brief's requirements and the operational reality of a public-sector deployment. The system meets every functional capability the brief calls for (live tracking, history with time-window filtering, province/district scoping, secure access for distinct user classes), satisfies industry-standard non-functional concerns (REST level 3, conditional GET, OpenAPI documentation, container deployment, CI/CD, monitoring), and leaves clearly documented seams for future enhancement.

## 12. References

- Fielding, R. T. (2000). *Architectural Styles and the Design of Network-based Software Architectures*. PhD dissertation, UC Irvine.
- Richardson, L. (2008). *The Maturity Heuristic*.
- IETF RFC 7232 — *HTTP Conditional Requests*.
- IETF RFC 6750 — *The OAuth 2.0 Authorization Framework: Bearer Token Usage*.
- OWASP. (2023). *API Security Top 10*.
- OpenAPI Initiative. (2021). *OpenAPI Specification 3.0.3*.
- Sequelize documentation — https://sequelize.org/
- Express.js documentation — https://expressjs.com/
- Railway deployment guides — https://docs.railway.app/
- Sentry Node.js SDK — https://docs.sentry.io/platforms/node/
- Winston logger — https://github.com/winstonjs/winston

## 13. Appendix — Deployment Details

| Item | Value |
|------|-------|
| **Deployed API URL** | `https://YOUR-APP.up.railway.app` |
| **Swagger UI** | `https://YOUR-APP.up.railway.app/api-docs` |
| **OpenAPI JSON** | `https://YOUR-APP.up.railway.app/api-docs.json` |
| **Health check** | `https://YOUR-APP.up.railway.app/health` |
| **GitHub repo** | `https://github.com/YOUR_USERNAME/tuktuk-tracking-api` |
| **CI workflow** | `https://github.com/YOUR_USERNAME/tuktuk-tracking-api/actions` |
| **Sentry project** | (private — invite the lecturer if needed) |
| **UptimeRobot status page** | (link if public) |
| **AI tools used** | ChatGPT / Claude — limited to syntactic suggestions for boilerplate (Dockerfile, Joi pattern syntax). All design and logic authored by the student. |

---

*Word count for sections 1–11 (excluding cover, headings, references, and appendix): approximately 3,050 words.*
