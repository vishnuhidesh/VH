# VH. Platform Architecture & Security Boundaries

## Component Topology

```text
Internet
   │
   ▼ HTTPS (TLS terminated by Cloudflare Edge)
Cloudflare Tunnel ("production-server")
   │
   ▼ http://127.0.0.1:8080  (loopback ONLY — no public ports)
┌────────────────────────────────────────────────────────┐
│ Docker Internal Network (vh_internal)                  │
│                                                        │
│  [nginx] ── /api/, /uploads/ ──► [backend:5000]        │
│     │                                  │               │
│     └────── / ───────────────► [frontend:8080]         │
│                                        │               │
│                                  [mongodb:27017]       │
│                                  (vh_mongo_data vol)   │
└────────────────────────────────────────────────────────┘
```

## Security Controls

- **Zero public database or API ports:** Only Nginx binds to host `127.0.0.1:8080`.
- **Non-root containers:** `backend` runs as `node`, `frontend` runs as unprivileged `nginxinc/nginx-unprivileged`.
- **Auth & Sessions:** `bcryptjs` (cost 12), short-lived JWT access tokens (15m), rotating SHA-256-hashed refresh tokens persisted in MongoDB with reuse detection and revocation on logout/password change.
- **Input & Query Hardening:** Zod validation on all write endpoints, recursive MongoDB operator sanitizer middleware (`sanitizeRequest`), Mongoose `strictQuery`, Helmet headers, edge CSP, and API/auth/newsletter rate limits.
- **Media Upload Hardening:** Whitelist of PNG/JPEG/WebP only (SVG explicitly rejected to block stored XSS), random UUID filenames, `X-Content-Type-Options: nosniff`, `MAX_UPLOAD_SIZE_MB` limit.
- **Production Safety:** `seedDev.js` refuses to execute when `NODE_ENV=production` or `ALLOW_DEV_SEED!=true`. Initial admin provisioning uses the idempotent `bootstrapAdmin.js` CLI script.

## Future Disposable Container Lab Architecture

The lab subsystem (`backend/src/services/labRuntimeService.js` + `Lab.runtimeSpec`) is intentionally decoupled from the main Express backend.

- **Today:** Task-based guided labs with answer hash verification, progressive hint reveals, and persistent learner completion tracking.
- **Future:** When enabling disposable Docker-based labs, **do not mount `/var/run/docker.sock` inside the Express backend**. Instead, deploy a dedicated lab orchestrator worker on a separate sandbox VLAN/host (Firecracker microVMs, gVisor, or rootless Docker with strict egress filtering, CPU/RAM/PID cgroup limits, and automatic TTL reaping). The main backend communicates with the orchestrator over mutual TLS (mTLS) with signed short-lived session requests.
