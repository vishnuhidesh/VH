# VH. — Vishnu Hidesh

Production-ready MERN cybersecurity publication, technical knowledge base, and hands-on lab platform hosted at [https://vishnuhidesh.in](https://vishnuhidesh.in).

## Architecture

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, TanStack Query, Lucide React, Markdown rendering (`react-markdown`, `remark-gfm`, `rehype-highlight`, `rehype-slug`)
- **Backend:** Node.js 22, Express 4, MongoDB 8, Mongoose, Zod validation, JWT + rotated HttpOnly refresh tokens, Winston structured logging, Helmet, rate limiting, safe image uploads
- **Edge Proxy:** Nginx reverse proxy bound strictly to `127.0.0.1:8080` on Ubuntu host behind existing Cloudflare Tunnel (`production-server`)
- **CI/CD:** GitHub Actions + GitHub Container Registry (GHCR) + Cloudflare Access Service Token SSH deployment with automatic rollback on failed health checks

## Project Structure

```text
VH/
├── frontend/                  # React + Vite + Tailwind editorial SPA
│   ├── public/images/         # Editorial monochrome assets
│   ├── src/
│   │   ├── components/        # Navbar, Footer, SearchModal, Markdown, CRUD views
│   │   ├── context/           # AuthContext with silent refresh
│   │   ├── lib/               # API client & helpers
│   │   └── pages/             # Home, Notes, Labs, Research, Learning, About, Auth, Profile, Admin
│   ├── Dockerfile             # Multi-stage -> unprivileged nginx
│   └── nginx.conf
├── backend/                   # Express + Mongoose REST API (/api/v1)
│   ├── src/
│   │   ├── config/            # env, db, logger
│   │   ├── controllers/       # auth, content, labs, learning, platform
│   │   ├── middleware/        # auth, validate, sanitize, upload, rateLimiter, errorHandler
│   │   ├── models/            # Mongoose schemas
│   │   ├── routes/v1/         # Versioned API router
│   │   ├── services/          # emailService, labRuntimeService interface
│   │   ├── scripts/           # bootstrapAdmin.js, seedDev.js (dev-only guarded)
│   │   └── utils/             # schemas, tokens, errors, helpers
│   ├── tests/                 # Vitest + Supertest integration tests
│   └── Dockerfile             # Multi-stage -> non-root node user
├── nginx/
│   └── default.conf           # Edge reverse proxy (loopback 8080)
├── scripts/
│   ├── dev.sh                 # Local hot-reload Docker dev environment
│   ├── build.sh               # Local production Docker build verification
│   ├── deploy.sh              # Server-side safe deploy script
│   ├── backup.sh              # MongoDB + uploads compressed backups
│   └── restore.sh             # Safe MongoDB restore
├── .github/workflows/
│   ├── ci.yml                 # PR checks: lint, tests, frontend & Docker builds
│   └── deploy.yml             # Main branch: build, GHCR push, deploy & auto-rollback
├── docs/
│   ├── DEPLOYMENT.md          # Complete Ubuntu (peralta) & Cloudflare Tunnel guide
│   └── ARCHITECTURE.md        # System design, security boundaries, future lab containers
├── docker-compose.yml         # Production Compose (internal net, persistent volumes)
├── docker-compose.dev.yml     # Development Compose (hot reload)
└── .env.example               # Environment variable template (never commit .env)
```

## Quick Start (Local Development on macOS)

### Option A: Docker Compose (Recommended)

```bash
cp .env.example .env
./scripts/dev.sh
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api/v1/health

Seed sample development content (**only works when `NODE_ENV!=production` and `ALLOW_DEV_SEED=true`**):

```bash
docker exec -it vh-dev-backend npm run seed:dev
```

Local dev accounts created by `seed:dev`:
- Admin: `admin@vishnuhidesh.local` / `DevAdmin#2026`
- Learner: `learner@vishnuhidesh.local` / `DevLearner#2026`

### Option B: Native Node + Local MongoDB

```bash
# Terminal 1 (backend)
npm --prefix backend install
npm --prefix backend run dev

# Terminal 2 (frontend)
npm --prefix frontend install
npm --prefix frontend run dev
```

## Verification Commands

```bash
npm run lint
npm run test
npm run build:frontend
./scripts/build.sh local
```

## Production Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the complete 12-step guide tailored to Ubuntu server **`peralta`**, domain **`vishnuhidesh.in`**, and existing Cloudflare Tunnel **`production-server`**.

## Security Notes

- Never commit `.env`, SSH keys, MongoDB credentials, or Cloudflare tokens.
- MongoDB and Express backend ports are never exposed to the host or internet.
- Nginx binds only to `127.0.0.1:8080`.
- Production refuses to run `seedDev.js`. Create your initial admin using `bootstrap:admin`.
- Untrusted code is never executed inside the backend container.
