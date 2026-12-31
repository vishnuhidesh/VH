# Production Deployment Guide — Ubuntu Server `peralta`

Target host: **Ubuntu Server (`peralta`)**  
Public domain: **`https://vishnuhidesh.in`**  
Existing Cloudflare Tunnel: **`production-server`**  
Host ingress: **`http://127.0.0.1:8080`** (Nginx container bound strictly to loopback)

> **Important:** Do **not** install Docker Desktop on Ubuntu Server. Do **not** expose SSH, MongoDB (`27017`), or Backend (`5000`) ports through UFW or your router. Keep your existing SSH hardening and firewall rules intact.

---

## 1. Install Docker Engine & Docker Compose Plugin

SSH into `peralta` using your existing Cloudflare Tunnel SSH workflow, then run:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg

sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Add your non-root deploy user to the docker group (note: equivalent to root privileges; restrict account access)
sudo usermod -aG docker "$USER"
newgrp docker

docker --version
docker compose version
```

Enable Docker on boot:

```bash
sudo systemctl enable --now docker
```

---

## 2. Create Production Directories

```bash
sudo mkdir -p /opt/vh-platform/backups /opt/vh-platform/nginx
sudo chown -R "$USER":"$USER" /opt/vh-platform
cd /opt/vh-platform
```

Clone your GitHub repository (or copy `docker-compose.yml`, `nginx/default.conf`, and `scripts/`):

```bash
git clone https://github.com/<your-github-username>/<your-repo-name>.git /opt/vh-platform
chmod +x /opt/vh-platform/scripts/*.sh
```

---

## 3. Configure Server-Side Environment Variables

Generate strong cryptographic secrets directly on `peralta`:

```bash
cp /opt/vh-platform/.env.example /opt/vh-platform/.env
chmod 600 /opt/vh-platform/.env

# Generate secrets to paste into .env
echo "MONGO_ROOT_PASSWORD=$(openssl rand -base64 32 | tr -dc 'A-Za-z0-9' | head -c 32)"
echo "JWT_ACCESS_SECRET=$(openssl rand -hex 64)"
echo "JWT_REFRESH_SECRET=$(openssl rand -hex 64)"
```

Edit `/opt/vh-platform/.env` with `nano /opt/vh-platform/.env`:

- `NODE_ENV=production`
- `APP_URL=https://vishnuhidesh.in`
- `CORS_ORIGIN=https://vishnuhidesh.in`
- `COOKIE_SECURE=true`
- `NGINX_BIND_ADDRESS=127.0.0.1`
- `NGINX_HOST_PORT=8080`
- `ALLOW_DEV_SEED=false`
- Set `MONGO_ROOT_USER`, `MONGO_ROOT_PASSWORD`, and matching `MONGO_URI` (note: keep password alphanumeric to avoid URL-encoding errors)
- Set `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (must differ)
- Set `GHCR_IMAGE_PREFIX=ghcr.io/<lowercase-github-username>/vh-platform`
- Set `IMAGE_TAG=latest` (CI/CD automatically pins immutable `sha-<commit>` tags)
- Set `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD` (min 12 chars), `ADMIN_BOOTSTRAP_NAME`

Never commit `.env` to Git.

---

## 4. Persistent MongoDB & Media Storage

`docker-compose.yml` creates named Docker volumes:

- `vh_mongo_data` → `/data/db`
- `vh_mongo_config` → `/data/configdb`
- `vh_uploads_data` → `/app/uploads`

These volumes live independently of application containers. **Rebuilding images or running `docker compose up -d --no-deps backend frontend nginx` never deletes or resets MongoDB data.**

> Never run `docker compose down -v` in production (`-v` deletes volumes!).

---

## 5. Configure Existing Cloudflare Tunnel (`production-server`)

Do **not** create a second tunnel. Add a public hostname route to your existing `production-server` tunnel pointing to `http://localhost:8080`:

### Via Cloudflare Zero Trust Dashboard
1. Go to **Zero Trust → Networks → Tunnels → `production-server` → Configure → Public Hostname**.
2. Add hostname:
   - Subdomain: *(blank)*
   - Domain: `vishnuhidesh.in`
   - Service Type: `HTTP`
   - URL: `localhost:8080`
3. Optionally add `www.vishnuhidesh.in` → `http://localhost:8080` (or redirect rule to apex domain).

### Via Local `cloudflared` Config (if CLI-managed)
In `/etc/cloudflared/config.yml`, add under `ingress:` above the catch-all `404`:

```yaml
ingress:
  - hostname: vishnuhidesh.in
    service: http://localhost:8080
  - hostname: www.vishnuhidesh.in
    service: http://localhost:8080
  # Keep your existing SSH ingress rule unchanged
  - service: http_status:404
```

Then validate and restart `cloudflared`:

```bash
cloudflared tunnel ingress validate
sudo systemctl restart cloudflared
```

---

## 6. Authenticate with GHCR (GitHub Container Registry)

If your GHCR packages are private, create a fine-grained or classic GitHub Personal Access Token with **read:packages** scope and log in on `peralta`:

```bash
echo "<YOUR_GHCR_READ_PAT>" | docker login ghcr.io -u <your-github-username> --password-stdin
```

(If you make the GHCR packages public, no login is required on the server.)

---

## 7. Deploy the First Production Release

```bash
cd /opt/vh-platform
docker compose up -d mongodb
docker compose pull backend frontend
docker compose up -d --no-deps backend frontend nginx
```

Verify local loopback health before testing via domain:

```bash
curl -fsS http://127.0.0.1:8080/healthz
curl -fsS http://127.0.0.1:8080/api/v1/health
```

Create your **initial Administrator account** (one-time, idempotent, zero demo content seeded):

```bash
docker compose exec backend npm run bootstrap:admin
```

Remove `ADMIN_BOOTSTRAP_PASSWORD` from `.env` afterward if desired.

Sign in at `https://vishnuhidesh.in/login`, open `/admin`, and begin publishing your real profile, notes, articles, research, labs, and learning paths.

---

## 8. Configure GitHub Actions CI/CD

### Recommended Architecture: Cloudflare Access Service Token SSH vs Self-Hosted Runner

| Approach | Public Ports | Host Attack Surface | Recommendation |
| --- | --- | --- | --- |
| **Cloudflare Access Service Token + `cloudflared access ssh`** (implemented in `deploy.yml`) | None (0 open) | Low — ephemeral GitHub-hosted runner connects using scoped Access service token + dedicated SSH deploy key | **Recommended** |
| Dedicated Self-Hosted Runner on `peralta` | None (0 open) | Higher — runner has persistent Docker socket access (effectively root) on the production host | Only use with strict branch protection, private repo, dedicated unprivileged runner user, and approval gates |

### Setup Steps for Cloudflare Access Service Token Deployment

1. In **Cloudflare Zero Trust → Access → Service Auth → Service Tokens**, create a token named `github-actions-vh-deploy`. Copy the `Client ID` and `Client Secret`.
2. In your existing Cloudflare Access Application protecting your SSH hostname (e.g., `ssh.vishnuhidesh.in`), add a **Service Auth** policy allowing the `github-actions-vh-deploy` token.
3. On `peralta`, generate a dedicated SSH deploy keypair (or use a restricted deploy user whose `~/.ssh/authorized_keys` contains the public key):
   ```bash
   ssh-keygen -t ed25519 -C "gh-actions-vh-deploy" -f /tmp/vh_deploy_key -N ""
   cat /tmp/vh_deploy_key.pub >> ~/.ssh/authorized_keys
   cat /tmp/vh_deploy_key   # copy into GitHub secret DEPLOY_SSH_PRIVATE_KEY
   rm -f /tmp/vh_deploy_key /tmp/vh_deploy_key.pub
   ```
4. In GitHub repository **Settings → Branches**, protect `main`:
   - Require pull request reviews and CI checks (`Lint, Test & Build Frontend`, `Verify Docker Builds`).
5. In GitHub repository **Settings → Environments**, create an environment named `production` (optionally enable required reviewers).
6. Add these **GitHub Actions Secrets** under **Settings → Secrets and variables → Actions** (or the `production` environment):
   - `CF_SSH_HOSTNAME` — your tunnel SSH hostname (e.g., `ssh.vishnuhidesh.in`)
   - `CF_ACCESS_CLIENT_ID` — Cloudflare Access Service Token Client ID
   - `CF_ACCESS_CLIENT_SECRET` — Cloudflare Access Service Token Client Secret
   - `DEPLOY_SSH_USER` — your non-root Ubuntu deploy user
   - `DEPLOY_SSH_PRIVATE_KEY` — private key matching `~/.ssh/authorized_keys`
   - `GHCR_READ_USER` — optional (required if GHCR package is private)
   - `GHCR_READ_TOKEN` — optional PAT with `read:packages`

---

## 9. Testing Deployments

1. Open a Pull Request targeting `main` → verifies `.github/workflows/ci.yml` passes linting, tests, frontend build, and Docker image builds.
2. Merge to `main` → `.github/workflows/deploy.yml` builds immutable `sha-<commit>` images, pushes to GHCR, deploys only `backend`, `frontend`, and `nginx`, preserves MongoDB, runs health checks, and rolls back automatically on failure.

---

## 10. Manual Rollback Procedure

Every deployment records the previous image tag in `/opt/vh-platform/.previous_tag`.

```bash
cd /opt/vh-platform
PREV_TAG=$(cat .previous_tag)
echo "Rolling back to: $PREV_TAG"
./scripts/deploy.sh "$PREV_TAG"
```

You can also roll back to any historical commit SHA tag published in GHCR (`sha-<12-char-commit>`).

---

## 11. Automated MongoDB & Uploads Backups

Test manually:

```bash
cd /opt/vh-platform
./scripts/backup.sh
```

Schedule daily encrypted-in-transit / compressed backups at 02:30 AM via `crontab -e`:

```cron
30 2 * * * /opt/vh-platform/scripts/backup.sh >> /opt/vh-platform/backups/backup.log 2>&1
```

Copy backups off-host periodically (e.g., `rclone` to S3/B2/R2 encrypted bucket).

Restore a backup:

```bash
cd /opt/vh-platform
./scripts/restore.sh backups/vh-mongodb-YYYYMMDDTHHMMSSZ.archive.gz
```

---

## 12. Monitoring Logs & Service Health

```bash
cd /opt/vh-platform
docker compose ps
docker compose logs -f --tail=100 backend
docker compose logs -f --tail=100 nginx
docker stats --no-stream

# Health probes
curl -sS http://127.0.0.1:8080/healthz
curl -sS http://127.0.0.1:8080/api/v1/health | python3 -m json.tool
```

All container logs rotate automatically via `json-file` driver (`max-size: 10m`, `max-file: 5`).
