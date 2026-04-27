# Architecture Document

## 1. Solution Architecture Overview

The Sri Lanka Tuk-Tuk Tracking API follows a **layered, modular, service-oriented architecture** running on Node.js with a single MySQL persistence layer. While the system is deployed as a single deployable unit (a "modular monolith"), it is structured internally so that each domain (auth, vehicles, locations, devices, master data) is independently testable and could be extracted into a microservice later without rewrites.

```
┌─────────────────────────────────────────────────────────────────┐
│                         Clients                                  │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────────────┐ │
│  │ HQ Console  │  │ Police Apps  │  │ GPS Tracking Devices   │ │
│  │ (browser)   │  │ (province /  │  │ (X-Device-Key auth)    │ │
│  │             │  │  district /  │  │                        │ │
│  │             │  │  station)    │  │                        │ │
│  └──────┬──────┘  └──────┬───────┘  └──────────┬─────────────┘ │
└─────────┼────────────────┼─────────────────────┼───────────────┘
          │                │                     │
          ▼                ▼                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                    API Gateway (port 8080)                       │
│ - Routes by path prefix                                          │
│ - Enforces per-group rate limits (auth/device/admin)             │
│ - Adds X-Request-ID, X-Forwarded-By headers                      │
│ - Returns 502 Bad Gateway on upstream failure                    │
└────────────────────────────────┬────────────────────────────────┘
                                 │ HTTP
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Express API Server (port 3000)                  │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Cross-cutting middleware                                 │   │
│  │ helmet • CORS • compression • request-ID • Morgan •     │   │
│  │ Sentry handlers • global rate limiter                   │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Per-route middleware                                     │   │
│  │ authenticate • authorize(role) • enforceScope •         │   │
│  │ validate(schema) • audit(action)                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌──────────┐  ┌───────────┐  ┌──────────┐  ┌────────────┐    │
│  │  Auth    │  │  TukTuk   │  │ Location │  │ Master     │    │
│  │ Routes   │  │  Routes   │  │  Routes  │  │ Data Routes│    │
│  └─────┬────┘  └─────┬─────┘  └────┬─────┘  └─────┬──────┘    │
│        │             │              │              │            │
│  ┌─────▼────┐  ┌─────▼─────┐  ┌────▼────┐  ┌──────▼──────┐    │
│  │ Auth     │  │ TukTuk    │  │ Location│  │  Master     │    │
│  │ Service  │  │ Service   │  │ Service │  │  Controller │    │
│  └─────┬────┘  └─────┬─────┘  └────┬────┘  └──────┬──────┘    │
│        └─────────────┴──────────────┴─────────────┘            │
│                            │                                    │
│  ┌────────────────────────────────────────────────────────┐   │
│  │ Sequelize Models (Province, District, PoliceStation,   │   │
│  │ User, TukTuk, Device, LocationPing, RefreshToken,      │   │
│  │ AuditLog) with associations                            │   │
│  └─────────────────────────┬──────────────────────────────┘   │
└────────────────────────────┼─────────────────────────────────────┘
                             ▼
                    ┌────────────────┐    ┌──────────────────┐
                    │     MySQL      │    │  Sentry / Winston │
                    │  (managed by   │    │  Logs / metrics   │
                    │    Railway)    │    │                  │
                    └────────────────┘    └──────────────────┘
```

## 2. Layered Design

| Layer | Responsibility | Examples |
|-------|---------------|----------|
| **Routes** | URL → handler mapping; declares middleware chain; Swagger annotations | `tuktukRoutes.js` |
| **Middleware** | Cross-cutting concerns | `auth.js`, `validate.js`, `rateLimiter.js` |
| **Controllers** | Translate HTTP ↔ service calls; build response envelopes; handle ETags | `tuktukController.js` |
| **Services** | Business logic, transactions, scope enforcement | `tuktukService.js` |
| **Models** | Schema, validation, associations, hooks | `User.js`, `TukTuk.js` |
| **Utils** | Reusable helpers (logger, response, errors) | `apiResponse.js`, `logger.js` |

This separation means:

- A controller can change response shape without touching business logic.
- A service can be reused by HTTP, queue, or scheduled job entry points.
- Tests can mock at any boundary (model → service → controller).

## 3. Data Model

```
Province (1) ── (N) District (1) ── (N) PoliceStation
                                         │
                                         │
                          (assignment) ──┘
User ─── belongs to ─── Province / District / Station

TukTuk ─── belongs to ─── Province + District
TukTuk ─── (1:1) ─── Device ─── (1:N) ─── LocationPing
                                  │
                                  └─── recordedAt + provinceId + districtId
                                       (denormalised for fast filtering)

User (1) ── (N) RefreshToken
User (1) ── (N) AuditLog
```

**Why denormalise province/district on `LocationPing`?**
The history endpoint accepts province/district filters across millions of pings. Joining to `tuktuks` for every read would cause table scans. We copy `provinceId`/`districtId` at write time so that an index on `(provinceId, recordedAt)` makes range queries O(log n).

## 4. Security Model

### 4.1 Authentication

- **Human users** authenticate with email + password → server returns:
  - `accessToken` (JWT, 15 min, signed HS256)
  - `refreshToken` (40-byte random hex, stored hashed in DB)
- Refresh tokens **rotate on use** (the old hash is revoked, a new one stored). This limits the blast radius of token theft.
- After 5 failed attempts an account is locked for 30 minutes.

### 4.2 Authorisation

Two layers:

1. **Role check** (`authorize('HQ_ADMIN', 'PROVINCIAL_ADMIN', …)`) — gates the *action*.
2. **Scope check** (`enforceScope` middleware) — gates the *data*.
   - `HQ_ADMIN` → unrestricted
   - `PROVINCIAL_ADMIN` → only their `provinceId`
   - `DISTRICT_ADMIN` / `STATION_OFFICER` → only their `districtId`

Scope is applied inside services (`applyScope(where, scope)`) so that even direct service calls cannot bypass it.

### 4.3 Device authentication

Tracking devices use a separate scheme:

- On registration the server generates a 64-character random key, stores its SHA-256 hash, and returns the plaintext key **once**.
- Every ping must include `X-Device-Serial` and `X-Device-Key`.
- The middleware looks up the device by serial, hashes the supplied key, and compares — constant-time via DB index lookup.
- Pings are rate-limited per device serial (600/min), not per IP, because many devices NAT through a single SIM gateway.

### 4.4 Defence in depth

| Threat | Mitigation |
|--------|-----------|
| SQL injection | Sequelize parameterised queries |
| XSS / clickjacking | Helmet headers (CSP, X-Frame-Options) |
| Brute force login | Rate-limiter + account lock |
| Credential stuffing | Strong password policy in `registerUserSchema` |
| Token theft | Short-lived access tokens; refresh rotation |
| Mass-assignment | Joi `stripUnknown: true` |
| DoS | Per-IP and per-device rate limits |
| Sensitive data in logs | Password excluded by default model scope; audit logs store IDs not bodies |

## 5. REST Maturity (Richardson Level 3)

| Level | Implementation evidence |
|-------|------------------------|
| **0 — HTTP only** | All endpoints are HTTP/JSON over /api/v1 |
| **1 — Resources** | Distinct URIs per noun: `/tuktuks`, `/devices`, `/pings`, `/provinces` |
| **2 — Verbs + status codes** | GET/POST/PUT/DELETE with 200/201/204/304/400/401/403/404/409/429/500 |
| **3 — HATEOAS** | `buildHateoasLinks` adds `_links` with `self`, `collection`, `update`, `delete`, plus contextual links (`history`, `live`) |

Conditional GET (RFC 7232):

- `ETag` is the MD5 of the resource snapshot (collection) or `updatedAt` (single).
- `Last-Modified` is set on single resources.
- A request with matching `If-None-Match` returns `304 Not Modified` with no body — saves bandwidth for police mobile clients on weak networks.

## 6. Observability

| Signal | Stack |
|--------|-------|
| Application logs | Winston with daily rotation, JSON format for aggregation |
| HTTP access logs | Morgan piped through Winston |
| Errors | Sentry (DSN-driven, optional) |
| Request tracing | Every request gets a UUID via `requestId` middleware; surfaces as `X-Request-ID` |
| Audit trail | `AuditLog` table (login, register, history view, suspend, etc.) |
| Health | `/health` endpoint reports DB connectivity + memory; suitable for UptimeRobot |
| Uptime monitoring | UptimeRobot free tier polls `/health` every 5 minutes |

## 7. Scalability Considerations

The system is currently a single-instance deployment but is designed to scale horizontally:

1. **Stateless API** — JWT validation is signature-based; no server-side session. New instances can be added behind a load balancer with no coordination.
2. **Distributed rate limiting** — `rate-limit-redis` is wired but optional. Set `REDIS_URL` and the limiter automatically uses Redis instead of in-memory store.
3. **Database indices** — composite indices on `(tukTukId, recordedAt)` and `(districtId, recordedAt)` keep history queries fast as the table grows.
4. **Bulk ingestion** — `POST /pings/batch` accepts up to 100 pings per call, reducing round-trips for offline-capable devices.
5. **Read replicas** — Sequelize's `replication` config can be added without code changes; reads route to replicas, writes to primary.
6. **Future: time-series store** — once pings exceed ~100M rows, the `location_pings` table can be migrated to TimescaleDB or partitioned by month.

## 8. Limitations & Future Work

- **No spatial queries yet** — current schema uses `DECIMAL(10,7)` for lat/lng. For "find all tuk-tuks within 5 km of point X", a `POINT` column with a spatial index (or PostGIS) would be needed.
- **No WebSocket / push** — clients must poll `/live` every few seconds. A future milestone would add Socket.IO with Redis pub/sub for real-time updates.
- **Limited offline support** — pings that fail to reach the server are not retried client-side (out of scope; we don't ship the device firmware).
- **Single-region deployment** — Railway region is fixed. A multi-region setup would need a CDN for static docs and a clustered DB.
- **No alerting yet** — anomalies (e.g., a tuk-tuk crossing a province boundary) are not flagged. Phase 2 of the system would add a rules engine.

## 9. Standards Followed

- **OpenAPI 3.0** for documentation
- **RFC 7232** for conditional GET
- **RFC 7235** for `WWW-Authenticate` semantics on 401
- **RFC 6750** for Bearer token usage
- **RFC 5424** log severity levels (mapped to Winston)
- **Twelve-Factor App** for config (env vars), logs (stdout), processes (stateless)
- **OWASP API Security Top 10 (2023)** — checked against each item; mitigations in §4.4

## 10. AI Tool Acknowledgement

Sections of boilerplate (Dockerfile templates, Joi pattern syntax) were drafted with assistance from generative AI tools and then reviewed and modified manually. All architectural decisions, database schema, business logic, and security model were authored by the student.
