# Deployment guide

The monorepo deploys as three free services:

| Component | Service | Free tier | Notes |
| --- | --- | --- | --- |
| Web (Next.js) | [Vercel](https://vercel.com) | Hobby — free, always on | Best Next.js host; understands npm workspaces |
| API (Express) | [Render](https://render.com) | Free web service | Sleeps after 15 min idle; ~30–50 s cold start |
| PostgreSQL | [Neon](https://neon.tech) | 0.5 GB — free, always | Scale-to-zero; do **not** use Render's free Postgres (expires after 30 days) |

The API reads `PORT` from the environment, enables `trust proxy`, and marks session cookies `Secure` in production, so no code changes are needed to deploy.

## 1. Database — Neon

1. Create a project at [neon.tech](https://neon.tech).
2. Copy the **pooled** connection string and append `?sslmode=require`.
3. This string is the `DATABASE_URL` for the API.

## 2. API — Render

### Option A: Blueprint (recommended)

1. Push this repository, then in Render: **New → Blueprint** and select the repo.
2. Render reads `render.yaml` at the repo root and creates the `interview-simulator-api` service.
3. When prompted, fill in the two `sync: false` variables:
   - `DATABASE_URL` — the Neon connection string from step 1.
   - `CORS_ORIGIN` — leave empty for now (set in step 4).

### Option B: Manual

| Setting | Value |
| --- | --- |
| Type | Web Service → Node |
| Root Directory | `apps/api` |
| Build Command | `cd ../.. && npm ci && npm run build --workspace @interview-simulator/shared --workspace @interview-simulator/api` |
| Start Command | `npx prisma migrate deploy && node dist/server.js` |

Environment variables:

| Key | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Neon connection string |
| `SESSION_SECRET` | Any random string, 32+ characters |
| `GUEST_IDENTIFIER_SALT` | Any random string, 8+ characters |
| `CORS_ORIGIN` | The Vercel URL (set in step 4) |
| `GUEST_DEMO_SESSION_LIMIT` | `1` (optional) |

Notes:

- Render injects `PORT` automatically; the server listens on it.
- Prisma migrations run on every deploy via `prisma migrate deploy` in the start command.
- The `prisma` CLI is in `dependencies` (not devDependencies) because both Render and Vercel build with `NODE_ENV=production`, which makes npm skip devDependencies.

## 3. Web — Vercel

1. Import the repository at [vercel.com/new](https://vercel.com/new).
2. Set **Root Directory** to `apps/web`.
3. Add the environment variable:
   - `API_PROXY_TARGET` = `https://<your-api>.onrender.com`
4. Deploy. Vercel installs workspace dependencies from the repo root, builds Next.js, and the `/api/:path*` rewrites proxy requests to the Render API, keeping cookies same-origin.

## 4. Close the loop

Copy the final Vercel URL (e.g. `https://interview-simulator.vercel.app`) into Render's `CORS_ORIGIN` environment variable and redeploy the API.

## Free-tier caveats

- **Render sleeps** the free API after 15 minutes without traffic; the first request afterwards waits for a cold start. To keep it warm you would need a paid plan or an external ping — both out of scope for the free tier.
- **Neon** scales the database to zero when idle; the first connection reactivates it automatically (sub-second latency).
- Both services are HTTPS by default, which is required for the `Secure` session cookie.

## Local production smoke test (optional)

```bash
npm run build
cd apps/api && NODE_ENV=production DATABASE_URL=... SESSION_SECRET=... npx prisma migrate deploy && node dist/server.js
cd apps/web && API_PROXY_TARGET=http://localhost:4000 npm run start
```
