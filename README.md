# Sri Lanka Tuk-Tuk Tracking API

> **NB6007CEM — Web API Development Coursework**
> **Student ID:** YOUR_STUDENT_ID_HERE
> **Module:** BSc (Hons) Computing — Coventry University
> **Author:** YOUR_NAME

A production-grade RESTful API for the Sri Lanka Police real-time three-wheeler (tuk-tuk) tracking and movement-logging system. The API supports live location tracking, historical movement logs, and province / district-wise operational visibility for authorised law enforcement users.

---

## 🚀 Live Deployment

| Resource | URL |
|----------|-----|
| **Production API** | `https://YOUR-APP.up.railway.app` |
| **Swagger UI**     | `https://YOUR-APP.up.railway.app/api-docs` |
| **OpenAPI JSON**   | `https://YOUR-APP.up.railway.app/api-docs.json` |
| **Health Check**   | `https://YOUR-APP.up.railway.app/health` |
| **Sentry Dashboard** | (private) |

---

## 📋 Features

- ✅ **REST Maturity Level 3** — proper resources, HTTP verbs, status codes, HATEOAS links
- ✅ **JWT authentication** with refresh-token rotation and role-based access control (RBAC)
- ✅ **Device API-key authentication** for tracking hardware
- ✅ **Conditional GET** with ETag / If-None-Match (304 Not Modified)
- ✅ **Pagination, filtering, sorting** on all collection endpoints
- ✅ **Joi validation** on every input
- ✅ **Rate limiting** per-endpoint group (auth, device, admin)
- ✅ **Structured logging** with Winston (rotating files + JSON for log aggregation)
- ✅ **Sentry error tracking** ready (just add DSN)
- ✅ **API Gateway** in front of the service (`src/gateway/gateway.js`)
- ✅ **Audit logging** to database for all sensitive actions
- ✅ **Swagger / OpenAPI 3.0** auto-generated documentation
- ✅ **Docker** multi-stage build, non-root container, healthcheck
- ✅ **CI/CD** via GitHub Actions (lint → test → build → deploy)
- ✅ **MySQL** persistence with Sequelize ORM
- ✅ **Realistic simulation data** — 9 provinces, 25 districts, 25+ stations, 200+ tuk-tuks, 1+ week of GPS pings

---

## 🏗️ Architecture

```
┌─────────────────┐      ┌──────────────────┐
│  Police Client  │─────▶│   API Gateway    │
│  (HQ/Province/  │      │  (rate limiting, │
│   District/Stn) │      │   auth, routing) │
└─────────────────┘      └────────┬─────────┘
                                  │
┌─────────────────┐               │
│ Tracking Device │──┐            ▼
│   (X-Device-    │  │   ┌─────────────────┐
│   Key auth)     │  └──▶│  Express API    │
└─────────────────┘      │  Server (Node)  │
                         │  - Controllers  │
                         │  - Services     │
                         │  - Validators   │
                         │  - Middleware   │
                         └────────┬────────┘
                                  │
                    ┌─────────────┴──────────────┐
                    ▼                            ▼
            ┌──────────────┐            ┌────────────────┐
            │    MySQL     │            │  Sentry/Winston│
            │  (Sequelize) │            │   (logging /   │
            └──────────────┘            │   monitoring)  │
                                        └────────────────┘
```

See `docs/ARCHITECTURE.md` for full design details.

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 18+ (ES Modules) |
| Framework | Express 4 |
| Database | MySQL 8 |
| ORM | Sequelize |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Validation | Joi |
| Documentation | Swagger / OpenAPI 3 |
| Logging | Winston + Morgan |
| Error Tracking | Sentry |
| Rate Limiting | express-rate-limit |
| Testing | Jest + Supertest |
| Containerisation | Docker (multi-stage) |
| CI/CD | GitHub Actions |
| Deployment | Railway |
| API Gateway | Express + http-proxy-middleware |

---

## 📦 Local Setup

### Prerequisites

- Node.js 18+
- MySQL 8+ (local or Docker)
- npm 9+

### 1. Clone and install

```bash
git clone https://github.com/YOUR_USERNAME/tuktuk-tracking-api.git
cd tuktuk-tracking-api
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# edit .env with your local DB credentials
```

### 3. Create the database

```bash
mysql -u root -p -e "CREATE DATABASE tuktuk_tracking;"
```

### 4. Seed master data + tuk-tuks

```bash
npm run db:seed
```

This creates:
- 9 provinces, 25 districts, 25+ police stations
- 1 HQ admin (`admin@police.lk` / `Admin@123456`)
- 9 provincial admins, 25 district admins, 10 station officers
- 200 tuk-tuks with registered GPS devices
- `device-keys.json` file containing device API keys (for simulation)

### 5. Generate 1 week of GPS pings (simulation)

```bash
npm run simulate
```

### 6. Run the API

```bash
npm run dev          # development with auto-reload
# or
npm start            # production mode
```

Visit:
- API root: http://localhost:3000
- Swagger: http://localhost:3000/api-docs
- Health: http://localhost:3000/health

### 7. (Optional) Run the API Gateway

In a second terminal:

```bash
npm run gateway
```

The gateway listens on port 8080 and proxies to the API on port 3000.

---

## 🐳 Docker

```bash
# Run everything (API + MySQL + Redis)
docker-compose up -d

# Build only the image
npm run docker:build

# Run with env file
npm run docker:run
```

---

## 🧪 Testing

```bash
npm test              # all tests
npm run test:watch    # watch mode
npm run test:coverage # with coverage report
```

---

## 🔐 Demo Credentials

After seeding:

| Role | Email | Password |
|------|-------|----------|
| HQ Admin | `admin@police.lk` | `Admin@123456` |
| Provincial Admin (Western) | `provincial.wp@police.lk` | `Admin@123456` |
| District Admin (Colombo) | `district.col@police.lk` | `Admin@123456` |
| Station Officer (Fort) | `officer.col-fort@police.lk` | `Officer@123` |

---

## 📡 API Endpoints (overview)

### Public

- `POST /api/v1/auth/login` — login, get access + refresh tokens
- `POST /api/v1/auth/refresh` — rotate refresh token
- `POST /api/v1/auth/logout`

### Authenticated (Bearer JWT)

- `GET /api/v1/auth/me` — current user
- `GET /api/v1/provinces` | `/districts` | `/stations` — master data
- `GET /api/v1/tuktuks` — paginated list (filter by province/district/status, search, sort)
- `GET /api/v1/tuktuks/:id` — single tuk-tuk (with HATEOAS links + ETag)
- `GET /api/v1/tuktuks/:id/history?from=&to=` — historical movement log
- `GET /api/v1/tuktuks/live` — all live locations in scope
- `GET /api/v1/tuktuks/:id/live` — single live location
- `POST /api/v1/tuktuks` — register tuk-tuk (HQ/PROV/DIST admin)
- `PUT /api/v1/tuktuks/:id` — update
- `DELETE /api/v1/tuktuks/:id` — HQ only
- `POST /api/v1/devices` — register tracking device → returns API key (one-time)

### Device-authenticated (X-Device-Key + X-Device-Serial)

- `POST /api/v1/pings` — single location update
- `POST /api/v1/pings/batch` — bulk upload (offline-capable devices)

Full details: visit `/api-docs` (Swagger UI).

---

## 🚢 Deployment to Railway

1. Push to GitHub (main branch).
2. Create a new Railway project → "Deploy from GitHub repo".
3. Add a MySQL plugin (Railway → New → Database → MySQL).
4. In your service's **Variables** tab, set:
   - `NODE_ENV=production`
   - `JWT_SECRET=<generate 32+ random chars>`
   - `JWT_REFRESH_SECRET=<generate 32+ random chars>`
   - `DATABASE_URL=${{MySQL.DATABASE_URL}}`
   - `SENTRY_DSN=<your sentry dsn>` (optional)
   - `DEFAULT_ADMIN_EMAIL=admin@police.lk`
   - `DEFAULT_ADMIN_PASSWORD=<strong password>`
5. After first deploy, run seed once:
   ```
   railway run npm run db:seed
   railway run npm run simulate
   ```

---

## 📊 Monitoring (Free Tools)

| Concern | Tool | Setup |
|---------|------|-------|
| Errors | **Sentry** | Add `SENTRY_DSN` env var |
| Uptime | **UptimeRobot** | Monitor `/health` every 5 min |
| Logs | **Better Stack** (Logtail) free tier | Pipe Winston output |
| API metrics | **Railway built-in** | Service → Metrics tab |

---

## 📁 Project Structure

```
tuktuk-tracking-api/
├── .github/workflows/      # CI/CD pipelines
├── docs/                   # Architecture, Postman collection, report
├── scripts/                # Simulation scripts
├── src/
│   ├── config/             # DB, app, swagger config
│   ├── controllers/        # Request handlers
│   ├── gateway/            # API Gateway service
│   ├── middleware/         # Auth, validation, rate limiting, errors
│   ├── models/             # Sequelize models + associations
│   ├── routes/             # Route definitions (with Swagger annotations)
│   ├── seeders/            # Master data + 200 tuk-tuks
│   ├── services/           # Business logic
│   ├── utils/              # Logger, response helpers, errors
│   ├── validators/         # Joi schemas
│   ├── app.js              # Express app
│   └── server.js           # Entry point
├── tests/
│   ├── unit/
│   └── integration/
├── Dockerfile
├── docker-compose.yml
├── jest.config.js
├── railway.json
└── package.json
```

---

## 🎓 Mapping to Coursework Rubric (Level 5 targets)

| Criterion | Where it's demonstrated |
|-----------|------------------------|
| REST Level 3 (HATEOAS) | `src/utils/apiResponse.js` (`buildHateoasLinks`), `tuktukController.getById` |
| Conditional GET | ETag + `If-None-Match` in `tuktukController` |
| Filtering / sorting | `tuktukService.list` + `listTukTukQuerySchema` |
| Authentication | `authService` JWT + refresh rotation + `auth.js` middleware |
| Authorisation (scopes) | `enforceScope` middleware + role-based controllers |
| Validation | Joi schemas in `validators/`, `validate` middleware |
| Rate limiting | `rateLimiter.js` with per-route-group limits |
| Audit logging | `audit` middleware + `AuditLog` model |
| Error handling | `errorHandler.js` + custom error classes |
| Documentation | Swagger UI at `/api-docs` |
| Testing | `tests/` directory |
| CI/CD | `.github/workflows/ci.yml` + `deploy.yml` |
| Containerisation | `Dockerfile` (multi-stage, non-root), `docker-compose.yml` |
| Monitoring | Sentry + UptimeRobot + Winston rotating logs |
| API Gateway | `src/gateway/gateway.js` |

---

## 📝 License

MIT — academic coursework submission.

---

## 🔗 Links

- **GitHub Repo:** https://github.com/YOUR_USERNAME/tuktuk-tracking-api
- **Coventry University:** https://www.coventry.ac.uk/
- **NIBM:** https://www.nibm.lk/
