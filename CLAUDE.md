# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

TaskFlow Lite implements the **same REST API twice** — once in Nest.js (`nestjs-api/`) and once in Spring Boot (`springboot-api/`) — against a single shared PostgreSQL database, with one Angular 22 frontend (`frontend-angular/`) that can talk to either. Domain: users, projects (owned by a user), tasks (belong to a project; `status`, `priority`), JWT auth with roles.

## Commands

Whole stack (Postgres + both APIs + UI):
```bash
cp .env.example .env
docker compose up --build -d
```
Ports: UI 4200, Nest 3000 (Swagger `/api/docs`), Spring 8080 (Swagger `/swagger-ui.html`), Postgres 5432. For local dev, run just the DB with `docker compose up -d postgres`.

Nest (`nestjs-api/`): `npm run start:dev` (watch), `npm run build`, `npm run migration:run|revert|generate`, `npm run lint[:fix]`, `npm run format[:check]` (ESLint 9 flat config + Prettier). No tests exist.

Angular (`frontend-angular/`): `npm start` (ng serve), `npm run build`, `npm run lint[:fix]`, `npm run format[:check]` (ESLint + angular-eslint + Prettier; a11y template rules are errors). `npm test` runs Vitest unit tests (`ng test` with the `@angular/build:unit-test` builder, `*.spec.ts` next to the code; currently `auth.service` and `error.interceptor`, the token-refresh logic). The project builds with `@angular/build:application`.

Spring (`springboot-api/`): Maven — `mvn spring-boot:run`, `mvn package`, `mvn spotless:check|apply` (google-java-format). google-java-format breaks on JDK 27; use JDK 21 (e.g. the `maven:3.9-eclipse-temurin-21` image). No tests exist.

Contract tests (`contract-tests/`, Vitest): one HTTP suite run against **both** APIs (Vitest projects `nest` and `spring`, same test files; `global-setup.ts` picks the base URL from the project name). Needs the stack up (`docker compose up -d`). `npm test` (both), `npm run test:nest|test:spring`, `npm run test:ratelimit` (separate, exhausts the login budget). Override URLs with `NEST_URL`/`SPRING_URL`. Register/login are limited to 5/min per IP, so users are created once per backend in global-setup (a rerun within a minute waits ~60s for the window to reset); keep new tests within that budget (auth.test.ts uses the remainder). Message text differs between stacks, so tests assert status and error shape, not wording. New endpoint or contract change → add a test here.

Prettier config (`.prettierrc.json`) is identical in `nestjs-api/` and `frontend-angular/`; change both together.

## Architecture

- **Two backends must stay contract-compatible.** Any endpoint, DTO field, validation rule, error shape, or pagination change in one (`TaskController`/`TasksController`, `PagedResponse`/`PaginationQueryDto`, `GlobalExceptionHandler`/`AllExceptionsFilter`, etc.) must be mirrored in the other, or the frontend breaks when switching targets. The packages mirror each other by feature: `auth`/`user`, `projects`/`project`, `tasks`/`task`.
- **Shared database, schema owned by migrations in both stacks.** Spring uses Flyway (`src/main/resources/db/migration/V1__...sql`) with `ddl-auto=validate`; Nest uses TypeORM migrations (`src/migrations/*.ts`, compiled and loaded from `dist/migrations/*.js`, `migrationsRun: true`, `synchronize: false`). Schema changes need a new migration in **both**, and entity/column names must match the SQL (tables `users`, `projects`, `tasks`; e.g. `password_hash`, `owner_id`, `project_id`). Do not rely on auto-sync. Spring's SQL is the source of truth: ids are `BIGSERIAL`/`bigint` (Spring validates this at startup and fails on `serial`). Nest's migration must match, and `main.ts` registers a `pg` parser for int8 so bigint ids stay numbers in JSON. Both APIs start at the same time and may create the tables first, so migrations must stay idempotent (`IF NOT EXISTS`) and Spring runs Flyway with `baseline-on-migrate=true`, `baseline-version=0`.
- **Profile:** `GET /users/me` (identical in both) returns `{id, name, email, role, stats: {projects, totalTasks, todo, inProgress, done}}` for the caller's own projects. `PATCH /users/me {name?, email?}` (identical in both) edits only those two fields, lower-cases the email, answers 409 if it is taken, 400 for anything else (role/password are not editable) and returns the same profile shape. The frontend profile page (`features/profile/`) renders it and has the edit form.
- **Routes have no `/api` prefix** on either backend (e.g. `POST /auth/login`); only Nest's Swagger lives under `/api/docs`.
- **Docker builds:** `package-lock.json` is committed in each Node project and the Dockerfiles use `npm ci` (after changing dependencies, regenerate the lockfile). There is no Maven wrapper, so Spring builds in a `maven:3.9-eclipse-temurin-21` image. The Nest and Spring runtime containers run as non-root; each service dir has a `.dockerignore` (keeps `.env`/`node_modules` out of images); Postgres is published on `127.0.0.1` only. To reset the DB schema, run `docker compose down -v` (wipes data).
- **JWT is shared config.** Both APIs read `JWT_SECRET` (compose passes the same value) and use bearer tokens; Spring: `config/JwtService`, `JwtAuthenticationFilter`, `SecurityConfig`; Nest: `auth/` + `common/guards/{jwt-auth,roles}.guard.ts`. There is **no default secret**: both refuse to start if `JWT_SECRET` is missing, under 32 bytes, or the old `change-this...` placeholder. Access tokens are HS256 (Spring pins it; jjwt would otherwise pick HS384/512 for long secrets) with `sub`=user id, `email`, `role`, so a token from one backend works on the other.
- **Auth contract (identical in both).** `POST /auth/login|refresh` return `{accessToken, refreshToken, tokenType, expiresIn}`; `POST /auth/logout {refreshToken}` → 204. Access tokens live 15 min (`ACCESS_TOKEN_TTL_MINUTES`); refresh tokens are opaque, 7 days (`REFRESH_TOKEN_TTL_DAYS`), stored as SHA-256 in `refresh_tokens` (shared table, migration in both), **rotated on every use**, and replaying a revoked one revokes all of that user's sessions. Passwords: BCrypt cost 10 in both, max 72 chars.
- **Ownership is enforced in the query, not just by role.** Non-admins only ever load projects/tasks they own; someone else's resource returns **404** (not 403) so ids can't be probed. Don't reintroduce "load, then compare owner, then 403". Spring passes an `AuthUser` principal (`@AuthenticationPrincipal`), Nest uses `req.user`.
- **Rate limiting (identical numbers, per client IP per minute):** login 5, register 5, refresh/logout 20, everything else 100. Nest: `@nestjs/throttler` (`@Throttle` in `auth.controller.ts`, global default in `app.module.ts`); Spring: Bucket4j in `config/RateLimitFilter`. Change both together. In-memory, so per instance; behind a reverse proxy all clients share one IP until trust-proxy / forwarded-header handling is added.
- **Security headers** are matched on purpose: Nest `helmet()` config in `main.ts` vs Spring `headers(...)` in `SecurityConfig` (same CSP string, frame DENY, no-referrer, COOP/CORP same-origin, HSTS, no-cache). Spring needs explicit `authenticationEntryPoint`/`accessDeniedHandler` (`ApiErrorWriter`) or anonymous requests get a bodyless 403 instead of the 401 JSON the frontend relies on.
- **Frontend backend switching:** `core/services/runtime-config.service.ts` holds a signal for the active target (`nest` | `spring`, persisted in `localStorage` key `taskflow_backend`) and takes base URLs from `src/environments/environment.ts` (defaults `http://localhost:3000` / `:8080`; `environment.prod.ts` is swapped in by `--configuration production` and the Dockerfile overrides it via `NEST_URL`/`SPRING_URL` build args). `api.service.ts` and `auth.service.ts` build requests from it; `auth.interceptor.ts` attaches the token. Standalone components, signals, functional routes (`app.routes.ts`, `auth.guard.ts`).
- **UI hardening:** `frontend-angular/security-headers.conf` (CSP etc.) is included by every nginx location; its `__NEST_URL__`/`__SPRING_URL__` placeholders are filled by the Dockerfile from the same build args as `environment.prod.ts`. The production Angular build sets `inlineCritical: false` so the CSP can forbid inline scripts. `SWAGGER_ENABLED=false` hides Swagger on both APIs (`main.ts` / `application.properties`). `SECURITY.md` documents the threat model and known limitations; update it when security behaviour changes. CI: `contract-tests/tests/security.test.ts` covers forged tokens, mass assignment and headers (it must not use register/login: their per-minute budget is used up).
- **CORS** origin defaults to `http://localhost:4200` in both (`CORS_ORIGIN` env).

## Configuration

Env vars (see `.env.example`): `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` and `JWT_SECRET` (both **required** by compose; generate with `openssl rand -base64 48`), optional `ACCESS_TOKEN_TTL_MINUTES`, `REFRESH_TOKEN_TTL_DAYS`. Nest reads `DB_HOST/PORT/USERNAME/PASSWORD/NAME`; Spring reads `SPRING_DATASOURCE_URL/USERNAME/PASSWORD`. Both default to `localhost:5432/taskflow_db`, postgres/password for local dev outside compose. Running an API outside Docker needs `JWT_SECRET` in its environment (Nest also loads `nestjs-api/.env` via dotenv). `.env` is gitignored; never commit it.

Frontend session handling: `auth.service.ts` keeps the refresh token in `localStorage` and de-duplicates concurrent refreshes (rotation makes a second parallel refresh look like a replay); `error.interceptor.ts` refreshes once on a 401 and retries, else sends the user to `/login`.
