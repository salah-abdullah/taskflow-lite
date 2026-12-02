# TaskFlow Lite — one API, two backends

[![Contract tests](https://github.com/salah-abdullah/taskflow-lite/actions/workflows/contract-tests.yml/badge.svg)](https://github.com/salah-abdullah/taskflow-lite/actions/workflows/contract-tests.yml)
[![Security scans](https://github.com/salah-abdullah/taskflow-lite/actions/workflows/security.yml/badge.svg)](https://github.com/salah-abdullah/taskflow-lite/actions/workflows/security.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

The **same REST API implemented twice**, in **Nest.js** and **Spring Boot**, against **one shared PostgreSQL database**, with **one Angular 22 frontend** that can switch between the two backends at runtime. A **contract-test suite** runs the same HTTP tests against both APIs to prove they behave identically.

The domain is deliberately small (users, projects, tasks, JWT auth with roles) so the interesting part is the engineering around it: keeping two stacks contract-compatible, a shared schema, and security that matches on both sides.

<!-- TODO: add a screenshot or GIF of the UI, including the backend switcher, e.g. docs/screenshot.png -->

## Architecture

```mermaid
flowchart LR
    UI["Angular 22 UI<br/>(nginx, :4200)"]
    Nest["Nest.js API<br/>:3000"]
    Spring["Spring Boot API<br/>:8080"]
    DB[("PostgreSQL<br/>:5432")]
    Tests["Contract tests<br/>(Vitest)"]

    UI -- "active backend<br/>(switchable)" --> Nest
    UI -- "active backend<br/>(switchable)" --> Spring
    Nest --> DB
    Spring --> DB
    Tests -. "same suite" .-> Nest
    Tests -. "same suite" .-> Spring
```

| Part | Stack |
| --- | --- |
| `frontend-angular/` | Angular 22 (standalone components, signals, functional routes), Vitest, ESLint + Prettier |
| `nestjs-api/` | Nest.js, TypeORM migrations, `@nestjs/throttler`, Helmet |
| `springboot-api/` | Spring Boot, Spring Security, Flyway, Bucket4j |
| `contract-tests/` | Vitest suite run against both APIs (`nest` and `spring` projects) |

## Key design decisions

- **Contract compatibility over convenience.** Endpoints, DTOs, validation rules, error shapes and pagination are identical in both backends. The contract tests assert status codes and error shape, not message wording, so each stack keeps its own idioms.
- **Shared schema, migrations in both stacks.** Flyway (Spring) and TypeORM (Nest) each own the schema through idempotent migrations (`IF NOT EXISTS`), because both APIs may start at the same time and race to create tables. `ddl-auto=validate` and `synchronize: false` mean neither stack auto-syncs the schema.
- **Cross-backend JWT.** Both APIs read the same `JWT_SECRET` and issue HS256 tokens with the same claims, so a token from one backend works on the other. Neither starts without a strong secret.
- **Refresh-token rotation with replay detection.** Opaque refresh tokens are stored as SHA-256 hashes and rotated on every use. Replaying a revoked token revokes all of that user's sessions. The frontend de-duplicates concurrent refreshes, since rotation would otherwise make a second parallel refresh look like a replay.
- **Ownership enforced in the query.** Non-admins only ever load projects and tasks they own, and someone else's resource returns **404**, not 403, so ids can't be probed.
- **Matching security layers.** Same rate limits (login/register 5 per minute per IP), same CSP and security headers, same password rules (BCrypt, max 72 chars). See [SECURITY.md](SECURITY.md) for the threat model, OWASP API Top 10 mapping and known limitations.

## Quick start

Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/) (WSL2 on Windows).

```bash
cp .env.example .env        # PowerShell: copy .env.example .env
# edit .env: set POSTGRES_PASSWORD and JWT_SECRET (openssl rand -base64 48)
docker compose up --build -d
```

Open http://localhost:4200. The first build takes a few minutes, and Spring Boot needs about 30 more seconds to become ready. Stop with `docker compose down` (add `-v` to also delete the database).

| Service | URL |
| --- | --- |
| Angular UI | http://localhost:4200 |
| Nest.js API (Swagger) | http://localhost:3000 (`/api/docs`) |
| Spring Boot API (Swagger) | http://localhost:8080 (`/swagger-ui.html`) |
| PostgreSQL | localhost:5432 |

## Running the contract tests

With the stack up (`docker compose up -d`):

```bash
cd contract-tests
npm ci
npm test                 # both backends
npm run test:nest        # or test:spring
npm run test:ratelimit   # separate: exhausts the login budget
```

Register and login are limited to 5 per minute per IP, so users are created once per backend in a global setup; a rerun within a minute waits about 60 seconds for the window to reset.

## Development without Docker

Start only the database, then run what you need in separate terminals:

```bash
docker compose up -d postgres

cd nestjs-api && npm install && npm run build && npm run start:dev      # :3000
cd springboot-api && mvn spring-boot:run                                # :8080, JDK 21 + Maven
cd frontend-angular && npm install && npm start                         # :4200
```

Running an API outside Docker needs `JWT_SECRET` in its environment. Switch between Nest and Spring from the UI; the choice is saved in `localStorage` (default: Nest).

Lint and format: `npm run lint` / `npm run format:check` in `nestjs-api/` and `frontend-angular/`; `mvn spotless:check` in `springboot-api/` (use JDK 21). Frontend unit tests: `npm test` in `frontend-angular/`.

## CI

- **Contract tests**: builds the stack and runs the shared suite against both APIs on every push and pull request.
- **Security**: Gitleaks, CodeQL, `npm audit` and Trivy, plus Dependabot for dependency updates.

## Configuration

Environment variables live in [.env.example](.env.example): `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` and `JWT_SECRET` (both required, no defaults), plus optional `ACCESS_TOKEN_TTL_MINUTES`, `REFRESH_TOKEN_TTL_DAYS` and `SWAGGER_ENABLED`. Routes have no `/api` prefix (e.g. `POST /auth/login`); only Nest's Swagger lives under `/api/docs`.

## License

[MIT](LICENSE)
