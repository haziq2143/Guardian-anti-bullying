# GUARDIAN Deployment Guide

This guide covers the two realistic deployment shapes for the current codebase:

1. **VPS / dedicated server** with a persistent disk — recommended for this build.
2. **Serverless (Vercel-style)** — possible, but requires moving the database off SQLite first.

> **Important:** the repository currently uses **SQLite** (`prisma/schema.prisma`) and local-disk evidence storage by default. That is perfect for a competition demo and a single VPS, but it is **not** compatible with an ephemeral serverless filesystem.

---

## 1. Pre-flight checklist

Before deploying, make sure you have:

- A domain name pointing at the server (or a Vercel project).
- HTTPS. Production session cookies are `Secure`, so login will silently fail over plain HTTP.
- Node.js **20.9+** (Node 22 recommended).
- A persistent disk for `prisma/dev.db` and `storage/evidence/` (VPS option).
- A strong `SESSION_SECRET` (at least 32 random characters).
- A backup destination outside the app server.
- A decision about demo data: **do not seed demo accounts on a real production instance**.

Generate a secret:

```bash
openssl rand -hex 32
```

---

## 2. Option A — VPS with SQLite (recommended)

This is the simplest path and matches the app's current defaults: one Node process, SQLite on disk, evidence files on disk, Caddy handling HTTPS.

### 2.1 Server preparation

On Ubuntu/Debian:

```bash
sudo apt update
sudo apt install -y caddy sqlite3 curl git
```

Install Node.js 22 system-wide (example with NodeSource):

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node --version   # must be >= 20.9
```

Create a dedicated user:

```bash
sudo useradd --system --create-home --shell /usr/sbin/nologin guardian
sudo mkdir -p /opt/guardian
sudo chown -R guardian:guardian /opt/guardian
```

### 2.2 Clone and install

```bash
sudo -u guardian git clone https://github.com/haziq2143/Guardian-anti-bullying.git /opt/guardian
cd /opt/guardian
sudo -u guardian npm ci
sudo -u guardian npx prisma generate
```

### 2.3 Environment

```bash
sudo -u guardian cp .env.example .env
sudo -u guardian nano .env
```

Minimum production values:

```dotenv
DATABASE_URL="file:./dev.db"
SESSION_SECRET="<output of openssl rand -hex 32>"
NEXT_PUBLIC_APP_NAME="GUARDIAN"
RESPONDER_SEARCH_RADIUS_KM="10"

# The app is behind Caddy on the same host.
TRUST_PROXY_HEADERS="true"

# Enable only after HTTPS works end-to-end.
ENABLE_HSTS="true"

# Local disk evidence (default).
EVIDENCE_STORAGE="local"
```

Lock down the file:

```bash
sudo chmod 600 /opt/guardian/.env
sudo chown guardian:guardian /opt/guardian/.env
```

### 2.4 Database initialization

**Fresh server (no data yet):**

```bash
cd /opt/guardian
sudo -u guardian npx prisma db push
# Optional for a demo instance only:
# sudo -u guardian npm run db:seed
```

**Existing database from an older GUARDIAN version:**

```bash
cd /opt/guardian
sudo -u guardian sqlite3 prisma/dev.db < prisma/migrations/20261207000000_unified_membership/migration.sql
sudo -u guardian npx prisma db push
```

> The repository currently uses `prisma db push` for schema sync. For long-term production maintenance, create a baseline migration and switch to `prisma migrate deploy`; do not mix `db push` and production migrations on the same database.

### 2.5 Build and run with systemd

```bash
cd /opt/guardian
sudo -u guardian npm run build
```

Create `/etc/systemd/system/guardian.service`:

```ini
[Unit]
Description=GUARDIAN anti-bullying platform
After=network.target

[Service]
Type=simple
User=guardian
Group=guardian
WorkingDirectory=/opt/guardian
EnvironmentFile=/opt/guardian/.env
ExecStart=/usr/bin/npm run start -- -p 3000
Restart=always
RestartSec=5
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

Enable it:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now guardian
sudo systemctl status guardian
```

If Node is managed with `nvm`, use the absolute path to `npm`/`node` in `ExecStart` instead of `/usr/bin/npm`.

### 2.6 HTTPS with Caddy

`/etc/caddy/Caddyfile`:

```caddyfile
guardian.example.org {
    encode zstd gzip
    reverse_proxy 127.0.0.1:3000
}
```

```bash
sudo systemctl reload caddy
```

Caddy obtains and renews the certificate automatically. Open only ports 80/443:

```bash
sudo ufw allow 80,443/tcp
sudo ufw enable
```

### 2.7 Backups

SQLite is a single file, so back it up with the online backup command (not by copying a live file):

```bash
sudo mkdir -p /var/backups/guardian
sudo sqlite3 /opt/guardian/prisma/dev.db \
  ".backup '/var/backups/guardian/dev-$(date +%F-%H%M).db'"
sudo tar -czf "/var/backups/guardian/evidence-$(date +%F-%H%M).tar.gz" \
  -C /opt/guardian/storage evidence
```

Example daily cron (`sudo crontab -e`):

```cron
15 2 * * * sqlite3 /opt/guardian/prisma/dev.db ".backup '/var/backups/guardian/dev-$(date +\%F).db'" && find /var/backups/guardian -name 'dev-*.db' -mtime +14 -delete
```

Copy backups off the server. A backup on the same disk does not survive disk loss.

### 2.8 Updates and rollback

```bash
cd /opt/guardian
sudo -u guardian git pull
sudo -u guardian npm ci
sudo -u guardian npx prisma generate
sudo -u guardian npx prisma db push
sudo -u guardian npm run build
sudo systemctl restart guardian
```

Take a database and evidence backup **before** any schema-changing update. Roll back the code with `git checkout <previous-commit>` and restore the matching database backup if the schema changed.

---

## 3. Option B — Serverless with Postgres + S3

Vercel/AWS Lambda cannot keep SQLite files or local evidence across invocations. This option requires code/configuration changes:

1. **Database**: change the Prisma provider from `sqlite` to `postgresql` (Neon, Supabase, RDS, etc.), set `DATABASE_URL`, and create migrations.
2. **Evidence**: set `EVIDENCE_STORAGE="s3"` and configure a private bucket.
3. **Realtime**: the current `/api/sos/stream` is a long-lived SSE response that polls the database. Vercel functions have execution limits, so SSE may disconnect; use a VPS for the full realtime demo or move to an external realtime service.
4. **Build**: run `npx prisma generate && npm run build` in the platform's build command.

Example environment for a serverless deployment:

```dotenv
DATABASE_URL="postgresql://user:pass@host/db?sslmode=require"
SESSION_SECRET="<32+ random chars>"
EVIDENCE_STORAGE="s3"
S3_BUCKET="guardian-evidence"
S3_REGION="auto"
S3_ENDPOINT="https://<account-id>.r2.cloudflarestorage.com"
S3_ACCESS_KEY_ID="..."
S3_SECRET_ACCESS_KEY="..."
S3_KEY_PREFIX="evidence"
S3_FORCE_PATH_STYLE="false"
ENABLE_HSTS="true"
TRUST_PROXY_HEADERS="true"
```

Keep the bucket private. GUARDIAN downloads evidence through the authenticated API; it does not expose public object URLs.

If you do not want to change the Prisma provider, deploy on a VPS instead.

---

## 4. Environment variable reference

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Yes | SQLite file URL or Postgres URL. |
| `SESSION_SECRET` | Yes | 32+ random characters. Rotating it invalidates all sessions. |
| `NEXT_PUBLIC_APP_NAME` | No | Display name, default `GUARDIAN`. |
| `RESPONDER_SEARCH_RADIUS_KM` | No | Platform radius, default `10`, capped at `50`. |
| `TRUST_PROXY_HEADERS` | No | `true` only behind a trusted reverse proxy. |
| `ENABLE_HSTS` | No | `true` only after HTTPS is confirmed working. |
| `EVIDENCE_STORAGE` | No | `local` (default) or `s3`. |
| `S3_BUCKET` | With S3 | Required when `EVIDENCE_STORAGE=s3`. |
| `S3_REGION` | No | Defaults to `auto`. |
| `S3_ENDPOINT` | No | Required for R2/MinIO/custom S3. |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | No | Omit if the runtime has an IAM role. |
| `S3_KEY_PREFIX` | No | Object key prefix, default empty. |
| `S3_FORCE_PATH_STYLE` | No | `true` for MinIO-style endpoints. |

---

## 5. Post-deploy smoke test

Run these against the deployed URL:

1. `GET /` returns 200 and the login page loads.
2. Check headers with `curl -I https://your-domain`:
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: DENY`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Strict-Transport-Security` when `ENABLE_HSTS=true`
3. Sign in as a normal member, send an SOS, accept it from a responder account, and resolve it.
4. Submit a report with a PNG/PDF; download the evidence as an authorized user; confirm an unrelated member gets `403`.
5. Open `/cases` as a handler, add a follow-up note, and confirm it appears in the case history.
6. Open `/admin` as an admin and confirm the audit log records login, SOS, and report events.
7. Restart the service and confirm sessions, reports, and evidence still exist.

Run the automated browser suite locally with:

```bash
npm run test:e2e:full
```

The E2E suite uses a separate `prisma/e2e.db` and resets it on every run.

---

## 6. Security checklist

- [ ] HTTPS is enforced; do not deploy production over plain HTTP.
- [ ] `SESSION_SECRET` is long, random, and never committed.
- [ ] `ENABLE_HSTS=true` only after HTTPS works.
- [ ] `TRUST_PROXY_HEADERS=true` only behind a trusted proxy.
- [ ] Demo accounts are removed/disabled in production.
- [ ] `storage/evidence/` or the S3 bucket is not publicly readable.
- [ ] Database and evidence backups are tested, encrypted, and stored off-server.
- [ ] Logs are shipped somewhere durable.
- [ ] Database credentials use least privilege.
- [ ] A real privacy policy, retention policy, and emergency disclaimer are reviewed by the organization operating GUARDIAN.

---

## 7. Troubleshooting

**Login succeeds but the next request is unauthenticated**
Production cookies are `Secure`. Use HTTPS end-to-end. If a proxy terminates TLS, make sure the browser-facing URL is HTTPS; do not test production login over `http://server-ip`.

**Prisma cannot find the database**
`DATABASE_URL="file:./dev.db"` is resolved relative to `prisma/schema.prisma`, so the file is `prisma/dev.db`. Use an absolute path if the working directory is uncertain.

**Evidence downloads return 404 after moving servers**
Copy `storage/evidence/` along with the database, or switch to S3 before migrating.

**SSE reconnects or stalls**
The stream polls the database every 2.5 seconds. Check proxy buffering and timeouts; Caddy generally works, but some proxies buffer `text/event-stream` and must be configured to disable buffering. Serverless platforms may enforce shorter function lifetimes.

**SQLite is locked**
Keep a single app instance, avoid long-running write transactions, and use `sqlite3 .backup` instead of copying a live database file.
