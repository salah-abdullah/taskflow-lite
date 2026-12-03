# Security

TaskFlow Lite is a learning/portfolio project, but it is built as if it were exposed to the internet. This document explains what is protected, how, where to find it in the code, and, just as important, what is **not** covered.

## Threat model

| Asset | Threat | Main defence |
|---|---|---|
| User accounts | Credential stuffing, brute force, user enumeration | BCrypt (cost 10), per-IP rate limits, identical errors and timing for unknown email vs wrong password |
| Sessions | Stolen or forged tokens | HS256-pinned JWTs, 15-minute access tokens, rotating refresh tokens with replay detection |
| Users' projects and tasks | Reading or changing another user's data (IDOR/BOLA) | Ownership enforced inside the database query; foreign resources return 404 |
| The API | Injection, mass assignment, oversized input, abuse | Parameterised queries (ORM), strict DTO validation, unknown fields rejected, length limits, rate limits |
| The browser client | XSS, clickjacking, MIME sniffing | CSP and hardening headers on the UI (nginx) and on both APIs; no `innerHTML` or `bypassSecurityTrust*` in the frontend |
| Secrets | Weak or committed secrets | No default `JWT_SECRET`, startup refuses weak or placeholder values; `.env` is git-ignored and excluded from Docker contexts |
| Supply chain | Vulnerable or malicious dependencies | Lockfiles with `npm ci`, `npm audit` and the contract-test security suite in CI |

## Controls (identical in both backends unless noted)

| Control | Nest.js | Spring Boot |
|---|---|---|
| Password hashing (BCrypt cost 10, max 72 chars) | [auth.service.ts](nestjs-api/src/auth/auth.service.ts) | [AuthService.java](springboot-api/src/main/java/com/example/taskflow/user/AuthService.java) |
| Login timing equalised (dummy hash for unknown emails) | `DUMMY_HASH` in auth.service.ts | `dummyHash` in AuthService.java |
| JWT: HS256 pinned, `sub`/`email`/`role` claims, secret ≥ 32 bytes | [jwt-auth.guard.ts](nestjs-api/src/common/guards/jwt-auth.guard.ts), [security.config.ts](nestjs-api/src/config/security.config.ts) | [JwtService.java](springboot-api/src/main/java/com/example/taskflow/config/JwtService.java) |
| Refresh tokens: opaque, stored as SHA-256, rotated on every use, replay revokes all sessions | auth.service.ts (`refresh`) | AuthService.java (`refresh`) |
| Ownership in the query, 404 instead of 403 | [projects.service.ts](nestjs-api/src/projects/projects.service.ts), [tasks.service.ts](nestjs-api/src/tasks/tasks.service.ts) | [ProjectService.java](springboot-api/src/main/java/com/example/taskflow/project/ProjectService.java), [TaskService.java](springboot-api/src/main/java/com/example/taskflow/task/TaskService.java) |
| Rate limiting: login/register 5, refresh/logout 20, other 100 per minute per IP | `@nestjs/throttler` ([auth.controller.ts](nestjs-api/src/auth/auth.controller.ts)) | Bucket4j ([RateLimitFilter.java](springboot-api/src/main/java/com/example/taskflow/config/RateLimitFilter.java)) |
| Input validation, unknown fields rejected | `ValidationPipe` in [main.ts](nestjs-api/src/main.ts) | Bean Validation + `fail-on-unknown-properties` |
| Security headers (CSP, HSTS, frame DENY, no-referrer, COOP/CORP) | Helmet in main.ts | [SecurityConfig.java](springboot-api/src/main/java/com/example/taskflow/config/SecurityConfig.java) |
| CORS limited to one origin, no wildcard | `enableCors` in main.ts | SecurityConfig.java |
| Uniform error shape, no stack traces or internals leaked | [all-exceptions.filter.ts](nestjs-api/src/common/filters/all-exceptions.filter.ts) | [GlobalExceptionHandler.java](springboot-api/src/main/java/com/example/taskflow/exception/GlobalExceptionHandler.java) |
| API docs can be switched off (`SWAGGER_ENABLED=false`) | main.ts | application.properties |

Infrastructure and pipeline:

- UI served by nginx with CSP, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` ([security-headers.conf](frontend-angular/security-headers.conf)); the CSP `connect-src` is generated from the same build arguments as the API URLs.
- Postgres is published on `127.0.0.1` only; API containers run as non-root users; `.dockerignore` keeps `.env` and `node_modules` out of images.
- CI: [contract-tests.yml](.github/workflows/contract-tests.yml) runs one HTTP suite against both APIs, including [security.test.ts](contract-tests/tests/security.test.ts) (forged and tampered tokens, `alg: none`, mass assignment, SQL-looking input, security headers). The workflow declares least-privilege token permissions (read-only).

## OWASP API Security Top 10 (2023) mapping

| Risk | Status |
|---|---|
| API1 Broken object-level authorization | Mitigated: ownership in the query, 404 for foreign ids, covered by contract tests |
| API2 Broken authentication | Mitigated: short-lived tokens, rotation + replay detection, rate limits. Gap: no per-account lockout (see below) |
| API3 Broken object property-level authorization | Mitigated: explicit response DTOs (no password hash), unknown request fields rejected |
| API4 Unrestricted resource consumption | Mitigated: rate limits, page size capped at 100, field length limits. Limits are per instance |
| API5 Broken function-level authorization | Mitigated: role guard / method security. `GET /users` and `PATCH /users/:id/role` are admin-only (403 otherwise, covered by contract tests); registration always creates `USER`, `PATCH /users/me` rejects `role`, and an admin cannot change their own role (so one always remains). The first admin comes from `ADMIN_EMAIL`/`ADMIN_PASSWORD` at startup |
| API6 Unrestricted access to sensitive business flows | Partly: registration is rate limited, no CAPTCHA or email verification |
| API7 Server-side request forgery | Not applicable: the APIs make no outbound requests from user input |
| API8 Security misconfiguration | Mitigated: hardened headers, no default secrets, restricted CORS, docs switchable |
| API9 Improper inventory management | Mitigated: two small APIs with one contract, enforced by the shared contract tests |
| API10 Unsafe consumption of APIs | Not applicable: no third-party APIs consumed |

## Known limitations (deliberate trade-offs)

These are documented rather than hidden. Each is a candidate for future work.

1. **Tokens live in `localStorage`.** Any XSS could read the refresh token. The CSP and the absence of dangerous DOM sinks reduce the risk; an `HttpOnly` cookie with CSRF protection would be the stronger design.
2. **Rate limiting is per client IP and in memory.** Behind a reverse proxy all clients share one IP until trusted-proxy handling is added, and limits are per instance (a shared store such as Redis would fix this).
3. **No per-account lockout or progressive delay.** A distributed attack against one account is not slowed by the per-IP limit.
4. **One `JWT_SECRET` is shared by both backends** so tokens are interchangeable. Compromising either backend compromises both. Asymmetric signing would avoid this.
5. **Role and account changes take effect only when the access token expires** (up to 15 minutes), because the role is carried in the token. This includes taking admin rights away: a demoted admin keeps admin access until their current access token expires.
6. **The applications connect to Postgres as the database owner**, since both run schema migrations. A split between a migration user and a least-privilege runtime user is a future improvement.
7. **The UI container serves plain HTTP.** HSTS and TLS are expected to be added by a reverse proxy in a real deployment.
8. **No email verification or password reset**, and no password-strength rules beyond length (8 to 72).
9. **Three moderate `npm audit` findings remain in the Nest API** (`glob`/`minimatch` pulled in by TypeORM 0.3, denial of service via crafted glob patterns). The app only passes fixed, developer-written glob patterns (migrations path), never user input, so they are not reachable. They clear with a TypeORM 1.x upgrade.
10. **Two CRITICAL `spring-webmvc` advisories (CVE-2026-47884, CVE-2026-47890) are known and unfixed** (reported by Trivy when scanning the image). Spring Boot 3.5.16 ships `spring-webmvc` 6.2.19, the last 6.2.x release, and the fixes exist only in Spring Framework 7.0.9+, which means a Spring Boot 4 migration. Other findings (Tomcat, Jackson, the PostgreSQL driver) are fixed by version overrides in `springboot-api/pom.xml`. Upgrading to Boot 4 and removing the ignore entries is the planned follow-up; until then the Spring API should not be exposed to untrusted networks.

Dependencies were brought current before publication (Spring Boot 3.5, NestJS 12, Angular 22); `npm audit --omit=dev --audit-level=high` is clean for both Node apps.

## Before you publish a fork or your own copy

1. Generate a strong `POSTGRES_PASSWORD` and `JWT_SECRET` (`openssl rand -hex 16`, `openssl rand -base64 48`); never reuse the examples.
2. After `git init`, run `git status` and `git diff --cached --stat` before the first commit and confirm `.env` is not listed.
3. If a secret is ever committed, rotate it immediately; deleting the commit is not enough.

## Reporting a vulnerability

This is a demo project. If you find an issue, please open a GitHub issue; for anything sensitive, contact the repository owner privately instead of posting details publicly.
