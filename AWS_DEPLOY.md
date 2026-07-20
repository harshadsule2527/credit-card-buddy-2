# Deploy CardTrack to AWS (EC2 + RDS)

This runbook takes you from an empty AWS account to a live, HTTPS-secured
CardTrack app running on a single EC2 instance, backed by a managed RDS
PostgreSQL database. It targets the **Mumbai (ap-south-1)** region for lowest
latency to Indian users, and stays within the AWS Free Tier where possible.

> **Cost note:** With a Free Tier account, `t3.micro`/`t4g.micro` EC2 and
> `db.t4g.micro` RDS are free for the first 12 months (750 hrs/month each).
> Outside Free Tier this runs roughly **$20–30/month**. Your $100–200 credit
> comfortably covers a year even if Free Tier lapses. Set a billing alarm
> (Step 9) so there are no surprises.

---

## Architecture

```
                    Internet
                       │
              (DNS: yourname.duckdns.org)
                       │
                       ▼
        ┌──────────────────────────────┐
        │   EC2 t3.micro (Mumbai)       │
        │                               │
        │   Caddy (:80/:443)  ──TLS──┐  │
        │      │ reverse_proxy       │  │
        │      ▼                     │  │
        │   app container (:8080)    │  │
        │   Node: API + static React │  │
        └───────────┬───────────────┘  │
                    │ TLS (5432)        │
                    ▼                   │
        ┌──────────────────────────────┐
        │   RDS PostgreSQL              │
        │   db.t4g.micro (private)      │
        └──────────────────────────────┘
```

- **One EC2 box** runs both containers via Docker Compose: the app and Caddy.
- **Caddy** auto-provisions a free Let's Encrypt certificate and terminates TLS.
- **RDS** is private — reachable only from the EC2 instance's security group.
- **DuckDNS** gives you a free subdomain pointing at the EC2 public IP. This is
  required because **Google OAuth and Let's Encrypt reject bare IP addresses**.

---

## Prerequisites

- An AWS account with Free Tier / credits.
- A GitHub account (the repo is already at
  `harshadsule2527/credit-card-buddy-2`).
- A Google account (for OAuth credentials).
- About 45–60 minutes.

Everything below is done in the **ap-south-1 (Mumbai)** region. Confirm the
region selector (top-right of the AWS console) says **Mumbai** before starting.

---

## Step 1 — Get a free domain (DuckDNS)

1. Go to <https://www.duckdns.org> and sign in (GitHub/Google).
2. Pick a subdomain, e.g. `cardtrack-you`. You'll get `cardtrack-you.duckdns.org`.
3. Leave the IP blank for now — you'll set it once the EC2 instance exists (Step 5).
4. Note your DuckDNS **token** (shown at the top of the page) — you'll use it to
   update the IP.

---

## Step 2 — Create the RDS PostgreSQL database

1. AWS Console → **RDS** → **Create database**.
2. Choose:
   - **Standard create**
   - Engine: **PostgreSQL** (latest 16.x)
   - Template: **Free tier**
3. Settings:
   - DB instance identifier: `cardtrack-db`
   - Master username: `cardtrack`
   - Master password: generate a strong one and **save it**.
4. Instance config: **db.t4g.micro** (Free Tier eligible).
5. Storage: 20 GiB gp3, disable storage autoscaling to avoid surprise costs.
6. Connectivity:
   - **Do NOT connect to an EC2 compute resource** (we'll wire the security
     group manually).
   - VPC: default.
   - Public access: **No**.
   - VPC security group: **Create new**, name it `cardtrack-db-sg`.
   - Availability Zone: no preference.
7. Additional config → Initial database name: `cardtrack`.
8. Create database. Wait ~5–10 min until status is **Available**.
9. Once available, open the DB → **Connectivity & security** → note the
   **Endpoint** (e.g. `cardtrack-db.xxxx.ap-south-1.rds.amazonaws.com`).

Your `DATABASE_URL` will be:
```
postgres://cardtrack:<PASSWORD>@<ENDPOINT>:5432/cardtrack
```

---

## Step 3 — Create the EC2 instance

1. AWS Console → **EC2** → **Launch instance**.
2. Name: `cardtrack-app`.
3. AMI: **Ubuntu Server 24.04 LTS** (arm64 if you pick a `t4g`, x86_64 for `t3`).
4. Instance type: **t3.micro** (x86_64) or **t4g.micro** (arm64) — both Free Tier.
5. Key pair: **Create new**, download the `.pem`, keep it safe (you SSH with it).
6. Network settings → **Edit**:
   - Auto-assign public IP: **Enable**.
   - Security group: **Create**, name `cardtrack-app-sg`, with inbound rules:
     - SSH (22) from **My IP** only.
     - HTTP (80) from **Anywhere** (0.0.0.0/0).
     - HTTPS (443) from **Anywhere** (0.0.0.0/0).
7. Storage: 20 GiB gp3 (Free Tier allows up to 30 GiB).
8. Launch. Note the instance's **Public IPv4 address**.

> **Tip — stable IP:** a stopped/started instance gets a new public IP. To keep
> a fixed IP, allocate an **Elastic IP** (EC2 → Elastic IPs → Allocate →
> Associate with the instance). One EIP attached to a running instance is free.
> If you skip this, you'll re-point DuckDNS after any stop/start.

---

## Step 4 — Let EC2 reach RDS (security groups)

The DB must accept connections from the app instance only:

1. EC2 → **Security Groups** → select `cardtrack-db-sg` → **Edit inbound rules**.
2. Add rule:
   - Type: **PostgreSQL** (port 5432)
   - Source: **Custom** → start typing `cardtrack-app-sg` and select it.
3. Save. Now only the app instance can talk to the database.

---

## Step 5 — Point DuckDNS at the instance

1. Back on <https://www.duckdns.org>, set your subdomain's IP to the EC2
   **Public IPv4** (or Elastic IP) from Step 3, and update.
2. Verify from your machine: `ping cardtrack-you.duckdns.org` should resolve to
   that IP (ping itself may be blocked, that's fine — DNS resolution is the point).

---

## Step 6 — Create Google OAuth credentials

1. Go to <https://console.cloud.google.com>.
2. Create a project (e.g. `CardTrack`).
3. **APIs & Services → OAuth consent screen**:
   - User type: **External**.
   - App name, support email, developer email — fill in.
   - Scopes: add `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`.
   - Test users: add your own Google email (while the app is in "Testing").
4. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**.
   - Authorized JavaScript origins: `https://cardtrack-you.duckdns.org`
   - Authorized redirect URIs:
     `https://cardtrack-you.duckdns.org/api/auth/google/callback`
5. Save. Note the **Client ID** and **Client secret**.

> The redirect URI must match `APP_URL` + `/api/auth/google/callback` exactly.

---

## Step 7 — Set up the server

SSH in (replace with your key and domain):
```bash
ssh -i cardtrack-key.pem ubuntu@cardtrack-you.duckdns.org
```

Install Docker + Compose plugin:
```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl git
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker ubuntu
```
Log out and back in so the `docker` group applies (or run `newgrp docker`).

Clone the repo:
```bash
git clone https://github.com/harshadsule2527/credit-card-buddy-2.git
cd credit-card-buddy-2
```

---

## Step 8 — Configure and launch

1. Download the RDS CA bundle into a `certs/` directory (the compose file mounts
   this directory into the app container at `/app/certs`):
   ```bash
   mkdir -p certs
   curl -o certs/rds-ca.pem https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem
   ```
2. Create the `.env` file from the template:
   ```bash
   cp .env.production.example .env
   nano .env
   ```
   Fill in (note: `DATABASE_SSL_CA_PATH` and `PORT`/`NODE_ENV` are already set in
   `docker-compose.yml`, so you only need these):
   ```
   DATABASE_URL=postgres://cardtrack:<PASSWORD>@<RDS-ENDPOINT>:5432/cardtrack
   DATABASE_SSL=true
   APP_URL=https://cardtrack-you.duckdns.org
   APP_DOMAIN=cardtrack-you.duckdns.org
   GOOGLE_CLIENT_ID=<from Step 6>
   GOOGLE_CLIENT_SECRET=<from Step 6>
   ```
   > The compose file already sets `DATABASE_SSL_CA_PATH=/app/certs/rds-ca.pem`
   > and mounts `./certs`. If you'd rather skip CA chain verification, set
   > `DATABASE_SSL=true`, remove the `DATABASE_SSL_CA_PATH` line from the `app`
   > service's `environment:` in `docker-compose.yml`, and skip the download in
   > step 1 — the connection stays encrypted, just unverified.
3. Run the database migration (creates all tables on the fresh RDS instance):
   ```bash
   docker compose run --rm app pnpm --filter @workspace/db run push
   ```
4. Start everything:
   ```bash
   docker compose up -d --build
   ```
5. Watch logs until healthy:
   ```bash
   docker compose logs -f
   ```
   Caddy will fetch a certificate on first request; give it a minute.

---

## Step 9 — Verify and finish

1. Visit `https://cardtrack-you.duckdns.org` — you should see the login page
   with a valid certificate (padlock).
2. Click **Continue with Google**, sign in with a test-user account → you land
   on the dashboard.
3. Health check: `https://cardtrack-you.duckdns.org/api/healthz` returns
   `{"status":"ok"}`.
4. **Set a billing alarm:** AWS Console → **Billing → Budgets → Create budget**
   → monthly cost budget (e.g. $10) with an email alert. This protects your
   credit balance.

---

## Operations

**Redeploy after code changes:**
```bash
cd credit-card-buddy-2
git pull
docker compose up -d --build
```

**Apply schema changes** (after pulling code with new migrations):
```bash
docker compose run --rm app pnpm --filter @workspace/db run push
```

**View logs:** `docker compose logs -f app` (or `caddy`).

**Restart:** `docker compose restart`

**Stop:** `docker compose down` (keeps data — RDS is separate; Caddy certs
persist in the `caddy_data` volume).

**Keep DuckDNS IP fresh** (only needed if you did NOT use an Elastic IP): add a
cron job on the instance:
```bash
(crontab -l 2>/dev/null; echo "*/5 * * * * curl -s 'https://www.duckdns.org/update?domains=cardtrack-you&token=<DUCKDNS-TOKEN>&ip=' >/dev/null") | crontab -
```

---

## Migrating data from Neon (optional)

If you want to carry existing cards/bills from the old Neon database into RDS:

```bash
# Dump from Neon (run locally or on the EC2 box)
pg_dump "postgres://<neon-connection-string>" \
  --no-owner --no-privileges --data-only \
  --table=credit_cards --table=bills > neon-data.sql

# Load into RDS
psql "postgres://cardtrack:<PASSWORD>@<RDS-ENDPOINT>:5432/cardtrack" < neon-data.sql
```

> **Important:** the schema now requires every card and bill to have a
> `user_id`. The old Neon data has no users, so a raw copy will fail the
> NOT NULL / foreign-key constraint. You'd need to (a) create a user row first,
> then (b) set `user_id` on the imported rows to that user's id. For a personal
> app it's usually simpler to start fresh and re-add your cards through the UI.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| App container exits on boot | Missing env var (fail-fast) | Check `docker compose logs app`; the message names the missing variable. |
| `redirect_uri_mismatch` from Google | Redirect URI doesn't match | Ensure it's exactly `https://<domain>/api/auth/google/callback` in Google Console and `APP_URL` matches. |
| Certificate errors / no HTTPS | DNS not pointing at the box, or ports 80/443 blocked | Verify DuckDNS IP and the `cardtrack-app-sg` inbound rules. |
| DB connection timeout | Security group not wired | Confirm `cardtrack-db-sg` allows 5432 from `cardtrack-app-sg`. |
| DB TLS error | CA path wrong / SSL off | Verify `DATABASE_SSL=true` and the CA file is mounted at `DATABASE_SSL_CA_PATH`. |
| Login works but data is empty | Fresh DB, expected | Add cards via the UI; each user sees only their own data. |
