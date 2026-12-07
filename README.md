<div align="center">

# TaskFlow Lite

### One API contract, two backends, one Angular UI.

A task manager built as an experiment: the **same REST API** implemented in **Nest.js** and again in **Spring Boot**, both on **one shared PostgreSQL schema**, with an **Angular 22** frontend that switches between them at runtime.<br/>
A contract-test suite runs against both to prove they behave identically.

<br/>

![Angular 22](https://img.shields.io/badge/Angular_22-DD0031?style=for-the-badge&logo=angular&logoColor=white)
![Nest.js](https://img.shields.io/badge/Nest.js-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Docker](https://img.shields.io/badge/Docker_Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)

[![Contract tests](https://github.com/salah-abdullah/taskflow-lite/actions/workflows/contract-tests.yml/badge.svg)](https://github.com/salah-abdullah/taskflow-lite/actions/workflows/contract-tests.yml)
![auth](https://img.shields.io/badge/auth-JWT_·_rotating_refresh_tokens-blue?style=flat-square)
![backends](https://img.shields.io/badge/backends-Nest.js_·_Spring_Boot_(experiment)-orange?style=flat-square)
[![License: MIT](https://img.shields.io/badge/license-MIT-lightgrey?style=flat-square)](LICENSE)

[**Demo**](#-demo) · [**The experiment**](#-the-experiment) · [**Features**](#-features) · [**Under the hood**](#-under-the-hood) · [**Structure**](#-project-structure) · [**Getting started**](#-getting-started) · [**Contact**](#-contact)

</div>

<br/>

## 🎬 Demo

<p align="center"><img src="media/demo.gif" alt="TaskFlow Lite demo: list and board views, backend switcher" width="100%" /></p>

<p align="center"><sub>The GIF is compressed. A <b>full-quality video</b> (1914×770, 30 fps) is in <a href="media/demo.mp4"><code>media/demo.mp4</code></a>.</sub></p>

## 🧪 The experiment

Can two very different stacks implement one API so faithfully that a frontend can't tell them apart?

TaskFlow Lite is the answer, built as a controlled comparison. The domain is deliberately small (users, projects, tasks, JWT auth with roles), so the interesting part is everything around it.

| | **Nest.js** | **Spring Boot** |
| --- | --- | --- |
| Role | Primary backend, the UI's default | Experimental twin, built to test the contract |
| Language | TypeScript | Java 21 |
| Schema | TypeORM migrations | Flyway migrations |
| Rate limiting | `@nestjs/throttler` | Bucket4j |
| Security headers | Helmet | Spring Security headers |
| Docs | Swagger at `/api/docs` | Swagger at `/swagger-ui.html` |

**The method:** one shared database, one JWT secret, one set of HTTP tests run against both APIs (Vitest projects `nest` and `spring`, same test files). A change to either backend that breaks the contract fails the suite.

**What the experiment turned up** (each of these is handled in the code):

- Spring Security answers anonymous requests with a bodyless 403 unless an explicit entry point writes the 401 JSON the frontend relies on.
- The JWT library silently picks HS384 or HS512 for long secrets, so Spring pins HS256 to stay interchangeable with Nest.
- Nest's `pg` driver returns `bigint` ids as strings, so a parser is registered to keep them numbers in JSON, while Spring's `ddl-auto=validate` fails at startup on `serial` instead of `bigserial`.
- Both APIs start at the same moment and may create the tables first, so every migration is idempotent and Flyway runs with a baseline.

## ✨ Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>🔐 Auth and sessions</h4>
      Register, login, logout and refresh with 15-minute access tokens and <b>rotating refresh tokens</b>. Replaying a revoked token revokes every session of that user.
    </td>
    <td width="50%" valign="top">
      <h4>🔀 Switchable backend</h4>
      Flip between Nest and Spring from the UI. The choice is persisted, and a token issued by one backend works on the other.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h4>📁 Projects and tasks</h4>
      Projects owned by a user, tasks inside them with a status and a priority, validated identically in both backends.
    </td>
    <td valign="top">
      <h4>🗂️ List and board views</h4>
      The same tasks as a list or as a Kanban-style board, with a stats bar and a project sidebar.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h4>🔎 Search, filters, pagination</h4>
      Text search across tasks, status and priority filters, and a shared paged response shape on both APIs.
    </td>
    <td valign="top">
      <h4>🛡️ Ownership by design</h4>
      Users only ever load what they own. Someone else's project or task answers <b>404</b>, not 403, so ids can't be probed.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h4>🚦 Rate limiting</h4>
      Identical limits on both stacks, per client IP per minute: login and register 5, refresh and logout 20, everything else 100.
    </td>
    <td valign="top">
      <h4>♿ Accessible UI</h4>
      Standalone components and signals, focus management in modals, and accessibility template rules enforced as lint errors.
    </td>
  </tr>
</table>

## 🔧 Under the hood

<div align="center">

| 2 | 1 | 59 | 12 | 17 |
| :---: | :---: | :---: | :---: | :---: |
| backends, one contract | shared PostgreSQL schema | contract tests, run on each backend | REST endpoints | frontend unit tests |

</div>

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

### Engineering decisions

| Challenge | Solution |
| --- | --- |
| Two backends can drift apart silently | One **contract suite** runs against both APIs. It asserts status codes and error shape, not message wording, so each stack keeps its own idioms |
| Two stacks, one database | Flyway (Spring) and TypeORM (Nest) both own the schema through **idempotent migrations** (`IF NOT EXISTS`), because either API may start first. Neither auto-syncs the schema |
| A token from one backend must work on the other | Both read the same `JWT_SECRET` and issue **HS256** tokens with the same claims. Neither starts without a secret of at least 32 bytes |
| Stolen refresh tokens | Opaque tokens stored as **SHA-256 hashes**, **rotated on every use**, with replay detection that revokes all of that user's sessions |
| Rotation breaks parallel refreshes | The frontend **de-duplicates concurrent refreshes**, since a second parallel refresh would look like a replay |
| Access control checked after loading | Ownership is **enforced inside the query**, so non-admins never load other users' rows. No "load, compare owner, 403" |
| Security headers must match | Same CSP string, frame deny, no-referrer, COOP/CORP, HSTS and no-cache on both, via Helmet on Nest and `headers(...)` on Spring |
| Login and register are rate limited | Contract tests create users **once per backend** in a global setup, and the suite stays inside the 5-per-minute budget |
| Frontend must target either API | A **runtime-config service** holds the active backend as a signal and builds every request URL from it. Environments and Docker build args set the base URLs |
| UI served from nginx under a strict CSP | A shared security-headers file is included by every location. The production build disables inlined critical CSS so the CSP can forbid inline scripts |
| Container hardening | Non-root runtime users, `.dockerignore` per service, Postgres published on `127.0.0.1` only, and no package managers left in the Nest runtime image |

The threat model, OWASP API Top 10 mapping and the known limitations are written up in [SECURITY.md](SECURITY.md).

## 📁 Project structure

```text
frontend-angular/src/app/
├── core/
│   ├── services/       api, auth (token refresh), runtime-config (backend switch), theme
│   ├── interceptors/   auth (attach token), error (refresh once on 401, retry)
│   ├── guards/         auth guard
│   └── models/         shared domain types
└── features/
    ├── login/          login and register with validation
    └── dashboard/      store, list and board views, filters, modals, toasts

nestjs-api/src/
├── auth/  users/  projects/  tasks/     Feature modules
├── common/                              Guards, filters, pagination DTOs
├── config/                              Env validation
└── migrations/                          TypeORM migrations

springboot-api/src/main/
├── java/com/example/taskflow/
│   ├── user/  project/  task/           Feature packages
│   ├── config/                          Security, JWT, rate limit filter
│   ├── exception/                       Global handler (same error shape as Nest)
│   └── common/                          Paged response, shared helpers
└── resources/db/migration/              Flyway migrations

contract-tests/tests/                    auth, projects, tasks, security, cross-backend, rate limit
```

## ✅ Quality

- [x] **Contract tests**: 59 HTTP tests, run against **both** backends on every push and pull request in CI
- [x] **Security tests** for forged and tampered tokens, `alg: none`, mass assignment, SQL-looking input and security headers
- [x] **Cross-backend test**: a token issued by one API is accepted by the other
- [x] **Frontend unit tests** (Vitest) for the token-refresh logic and the error interceptor
- [x] **Lint and format** with ESLint and Prettier (Nest and Angular) and Spotless with google-java-format (Spring)
- [x] **Reproducible builds**: lockfiles with `npm ci`, and everything builds in Docker

## 🧰 Tech stack

| Area | Tools |
| --- | --- |
| Frontend | Angular 22 (standalone components, signals, functional routes), RxJS, nginx |
| Backend A | Nest.js, TypeORM, `@nestjs/throttler`, Helmet, class-validator, Swagger |
| Backend B | Spring Boot, Spring Security, Spring Data JPA, Flyway, Bucket4j, jjwt, springdoc |
| Database | PostgreSQL |
| Testing | Vitest (contract suite and frontend unit tests) |
| Tooling | Docker Compose, GitHub Actions, ESLint, Prettier, Spotless |

## 🚀 Getting started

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
| Nest.js API | http://localhost:3000 (Swagger: `/api/docs`) |
| Spring Boot API | http://localhost:8080 (Swagger: `/swagger-ui.html`) |
| PostgreSQL | localhost:5432 |

### Run the contract tests

With the stack up:

```bash
cd contract-tests
npm ci
npm test                 # both backends
npm run test:nest        # or test:spring
npm run test:ratelimit   # separate: exhausts the login budget
```

Register and login are limited to 5 per minute per IP, so a rerun within a minute waits about 60 seconds for the window to reset.

### Development without Docker

```bash
docker compose up -d postgres

cd nestjs-api && npm install && npm run build && npm run start:dev      # :3000
cd springboot-api && mvn spring-boot:run                                # :8080 (JDK 21 + Maven)
cd frontend-angular && npm install && npm start                         # :4200
```

Running an API outside Docker needs `JWT_SECRET` in its environment. Environment variables are listed in [.env.example](.env.example). Routes have no `/api` prefix (e.g. `POST /auth/login`); only Nest's Swagger lives under `/api/docs`. Set `SWAGGER_ENABLED=false` to hide the API docs on both backends. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to create the first admin at startup (or promote that account if it already exists); admins then manage roles on the **Users** page (`GET /users`, `PATCH /users/:id/role`).

## 📬 Contact

<div align="center">

**Salah Abdullah**

[![GitHub](https://img.shields.io/badge/GitHub-salah--abdullah-181717?style=for-the-badge&logo=github)](https://github.com/salah-abdullah)

Questions or feedback? Open an issue or reach out on GitHub.

Licensed under the [MIT License](LICENSE).

</div>
