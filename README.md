# Interview Simulator

An AI-powered system design interview simulator. Practice realistic interviews with an AI interviewer that asks follow-up questions, challenges assumptions, and evaluates you — in **English, Arabic, or a natural mix of both**.

- **Docs:** [Architecture](docs/ARCHITECTURE.md) · [Roadmap](docs/ROADMAP.md) · [AI interviewer options](docs/AI-INTERVIEWER.md) · [Feature ideas](docs/FEATURES.md)

## Stack

| Area | Choice |
|---|---|
| Frontend | Next.js (App Router) + TypeScript + Tailwind CSS + next-intl |
| Backend | Express + TypeScript |
| Database | PostgreSQL + Prisma |
| Auth | Server-side sessions (express-session) stored in PostgreSQL, HttpOnly cookies, bcrypt password hashing |
| Validation | Zod schemas shared between client and server (`@interview-simulator/shared`) |
| Tests | Node test runner + supertest |
| CI | GitHub Actions: lint, typecheck, tests, migrations, build |

## Monorepo layout

```
apps/web      Next.js UI (bilingual en/ar, RTL-ready)
apps/api      Express API (auth, guest demo, health)
packages/shared  Shared zod schemas, DTO types, locales, constants
docs/         Architecture, roadmap, product notes
```

## Getting started

Prerequisites: Node.js 20+ and Docker (for PostgreSQL).

```bash
npm install

cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

docker compose up -d        # starts PostgreSQL on :5432
npm run db:migrate          # creates tables
npm run dev                 # runs API (:4000) and web (:3000) together
```

Open http://localhost:3000. Try the demo, create an account, and you land on the dashboard.

### Useful scripts

| Command | What it does |
|---|---|
| `npm run dev` | API + web in watch mode |
| `npm run build` | Build shared → api → web |
| `npm run test` | Shared + API tests |
| `npm run typecheck` | TypeScript across all packages |
| `npm run lint` | ESLint for the web app |
| `npm run db:migrate` | Apply migrations in dev |
| `npm run db:deploy` | Apply migrations in CI/production |
| `npm run db:studio` | Prisma Studio |

### Environment variables

`apps/api/.env` (see `apps/api/.env.example`):

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Secret used to sign session cookies (32+ chars) |
| `SESSION_COOKIE_NAME` | Cookie name (default `interviewer.sid`) |
| `SESSION_MAX_AGE_HOURS` | Session lifetime (default 168 = 7 days) |
| `CORS_ORIGIN` | Allowed browser origins for direct API access |
| `GUEST_DEMO_SESSION_LIMIT` | Demo sessions allowed per visitor (default 1) |
| `GUEST_IDENTIFIER_SALT` | Salt for hashing visitor IPs (never store raw IPs) |

`apps/web/.env` (see `apps/web/.env.example`):

| Variable | Purpose |
|---|---|
| `API_PROXY_TARGET` | Where `/api/*` requests are proxied (default `http://localhost:4000`) |

## Bilingual & RTL

- Routes are locale-prefixed: `/en/...`, `/ar/...`.
- Arabic pages render with `dir="rtl"`; layouts use logical CSS properties so components mirror automatically.
- All validation errors travel as i18n keys from the API and are rendered in the user's language.
- The interview language is a product feature: sessions are planned to support Arabic, English, and natural code-switching (English technical terms inside Arabic sentences). See `docs/AI-INTERVIEWER.md`.

## Security notes

- The browser never sees database or AI provider secrets; the web app holds none.
- Passwords are bcrypt-hashed (12 rounds); login failures are indistinguishable for existing vs unknown emails.
- Session cookies are HttpOnly, SameSite=Lax, Secure in production; IDs rotate on login/register.
- Guest usage is tracked by salted, hashed IP — raw IPs are never stored.

## Product name

"Interview Simulator" is a placeholder. Naming and branding are open decisions — see the PRD's open questions.
