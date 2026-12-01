# TaskFlow Lite — Nest.js vs. Spring Boot + Angular

A full-stack project with two backends (**Nest.js** and **Spring Boot**) that expose the same API contract, a shared **PostgreSQL** database, an **Angular** frontend, and **Docker Compose** for running everything.

## Default URLs when running with Docker Compose
- **Angular UI (Nginx):** http://localhost:4200
- **Nest.js API:** http://localhost:3000 (Swagger: http://localhost:3000/api/docs)
- **Spring Boot API:** http://localhost:8080 (Swagger: http://localhost:8080/swagger-ui.html)
- **PostgreSQL:** localhost:5432

## Requirements
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (uses WSL2 on Windows)

## Quick start
```bash
cp .env.example .env        # on PowerShell: copy .env.example .env
# edit .env: set POSTGRES_PASSWORD and JWT_SECRET (openssl rand -base64 48) — compose won't start without them
docker compose up --build -d
```
Then open http://localhost:4200. The first build takes a few minutes, and Spring Boot may need about 30 more seconds after that to become ready.

To stop: `docker compose down` (add `-v` to also delete the database data).

## Running without Docker (development)
Start only the database:
```bash
docker compose up -d postgres
```
Then, in separate terminals:
```bash
# Nest.js (port 3000)
cd nestjs-api && npm install && npm run build && npm run start:dev

# Spring Boot (port 8080) — requires JDK 21 and Maven
cd springboot-api && mvn spring-boot:run

# Angular (port 4200)
cd frontend-angular && npm install && npm start
```
Run only the backend you want, then switch between Nest and Spring from the UI (the choice is saved in `localStorage`; the default is Nest).

## Notes
- Both backends share one database and one schema (`BIGINT` ids, and the `password_hash` column). Any schema change must be added as a migration in **both** projects (Flyway in Spring, TypeORM in Nest).
- Routes have no `/api` prefix, e.g. `POST /auth/register` and `POST /auth/login`. Only Nest's Swagger lives under `/api/docs`.
- Environment variables are in `.env.example`: `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `JWT_SECRET` (required, no default), and optional `ACCESS_TOKEN_TTL_MINUTES` / `REFRESH_TOKEN_TTL_DAYS`.
- Licensed under the [MIT License](LICENSE).
- Full threat model, control list, OWASP API Top 10 mapping and known limitations: see [SECURITY.md](SECURITY.md). Set `SWAGGER_ENABLED=false` to hide the API docs on both backends.
- Security (identical in both backends): BCrypt password hashing, 15-minute access tokens plus rotating refresh tokens (`/auth/refresh`, `/auth/logout`), per-user ownership checks on projects and tasks (other users' resources return 404), rate limiting (login/register 5 per minute per IP), input validation, and security headers (Helmet on Nest, Spring Security headers on Spring).
