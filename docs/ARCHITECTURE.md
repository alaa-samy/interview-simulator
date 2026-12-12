# Architecture

## Overview

The project is an npm-workspaces monorepo with three packages:

```
interview-simulator/
├── apps/
│   ├── web/    Next.js (App Router) + TypeScript + Tailwind CSS — UI layer
│   └── api/    Express + TypeScript + Prisma — application/business/persistence layers
├── packages/
│   └── shared/ Contracts shared by both apps: zod schemas, DTO types, locales, constants
└── docs/
```

- **web** never talks to the database and never holds secrets. It talks to the API over HTTP.
- **api** owns all persistence and all future AI-provider secrets.
- **shared** is the single source of truth for request/response contracts and validation rules, so the client validates with exactly the same rules the server enforces.

In development the browser calls `http://localhost:3000/api/*`; `next.config.ts` rewrites those requests to the Express server (`API_PROXY_TARGET`, default `http://localhost:4000`). This keeps session cookies same-origin and removes CORS from the critical path. CORS with credentials is still configured on the API for direct access (server-to-server, mobile clients, tests).

## API layering (SOLID in practice)

```
apps/api/src/
├── config/          env.ts — zod-validated environment (fail fast at boot)
├── modules/         Feature modules, each self-contained:
│   ├── auth/        auth.routes → auth.controller → auth.service → auth.dto
│   └── guest/       guest.routes → guest.controller → guest.service → guest.identifier
├── platform/        Cross-cutting infrastructure (no feature knowledge):
│   ├── db/          Prisma client singleton
│   ├── session/     express-session config + Prisma-backed session store
│   └── http/        AppError, asyncHandler, notFound, central errorHandler
└── app.ts           Composition root: middleware + routers are wired here
```

How the principles map:

| Principle | Where it shows up |
|---|---|
| Single responsibility | Routes only route; controllers orchestrate HTTP; services own business rules; the store only persists sessions. |
| Open/closed | New features are new modules under `modules/` plus one line in `app.ts`; no existing module changes. |
| Liskov / Interface segregation | `PrismaSessionStore` implements the `express-session` `Store` contract, so the session engine can be swapped without touching auth code. |
| Dependency inversion | Services depend on the injected `prisma` client and throw `AppError`s — controllers and the error handler depend on abstractions (`ErrorCode`, `FieldErrors` from `shared`), not on concrete transport details. |

## Error & i18n contract

Errors are always returned as structured bodies and never leak internals:

```json
{
  "code": "VALIDATION_ERROR",
  "message": "apiErrors.VALIDATION_ERROR",
  "fieldErrors": { "email": "authErrors.emailInvalid" }
}
```

Every message is an **i18n key**, not prose. The API stays language-neutral; `apps/web/messages/{en,ar}.json` renders the right language. Adding a language means adding one JSON file — no API changes.

## Authentication

- Passwords hashed with bcrypt (12 rounds) — never stored or logged in plaintext.
- Server-side sessions (`express-session`) persisted in PostgreSQL through the Prisma store; the cookie is `HttpOnly`, `SameSite=Lax`, and `Secure` in production.
- Session ID is regenerated on register/login (session-fixation defense) and destroyed on logout.
- `/api/auth/me` is the single source of truth for identity; the dashboard verifies it server-side (SSR) on every request and middleware only does a cheap cookie presence check for fast redirects.
- Login failures always return the same generic `AUTH_INVALID_CREDENTIALS` error whether or not the email exists.

## Internationalization & RTL

- `next-intl` with locale-prefixed routing: `/en/...` and `/ar/...` (`localePrefix: "always"`).
- The `[locale]` layout sets `lang` and `dir` (`rtl` for Arabic) on `<html>`.
- Styling uses logical CSS properties (`ms/me`, `text-start`, flexbox/grid), so the same components mirror correctly without duplicate RTL stylesheets.
- The language switcher preserves the current path and swaps only the locale segment.
- Locale list, default locale, and RTL detection live in `@interview-simulator/shared` so the API can use the same vocabulary later (e.g. choosing the interview language).

## Guest demo

`POST /api/guest/demo/start` records usage per hashed IP (`sha256(ip + salt)`, never the raw IP) against a configurable limit (`GUEST_DEMO_SESSION_LIMIT`). The limit-reached response drives the sign-up CTA. When the interview engine lands, the same module becomes the gate in front of guest interview sessions.

## Testing strategy

- `packages/shared`: unit tests for validation schemas (password policy, email normalization, mismatch detection).
- `apps/api`: integration-style tests over the Express app with `supertest` (health, structured error contract, auth guard) — no database required because they exercise validation and guards, not persistence.
- Web: verification is `next build` + ESLint + `tsc --noEmit`; component and E2E tests (Playwright) are planned with the interview module.

CI (`.github/workflows/ci.yml`) runs all of the above plus `prisma migrate deploy` against a real PostgreSQL service container.
