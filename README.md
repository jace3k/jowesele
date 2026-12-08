# Wesele: wedding guest app

A private web app for our wedding. Each household gets a printed invitation with a unique QR code that opens the app already personalized, with no login. Guests can see all the information, confirm attendance (RSVP), upload photos and more. The couple manage everything in `/admin`.

UI language: **Polish**. Code and docs: English. Conventions and architecture are in [CLAUDE.md](CLAUDE.md).

> **Status: feature-complete.** Guest pages (RSVP, plan, venues, accommodation, photos, guestbook, music, seating) and the admin panel are built. Any new gap gets a `TODO(<area>)` marker (`grep -rn "TODO(" src scripts public`).

## Stack

| Area        | Choice                                                                 |
| ----------- | ---------------------------------------------------------------------- |
| App         | Next.js 16 (App Router, standalone), React 19, TypeScript strict       |
| UI          | Tailwind CSS v4, shadcn/ui (Radix)                                     |
| DB          | PostgreSQL 16, Drizzle ORM + drizzle-kit (SQL migrations), postgres.js |
| Validation  | zod 4                                                                  |
| Guest auth  | Invitation token in the QR → HMAC-signed httpOnly cookie               |
| Admin auth  | Better Auth (email + password, argon2id, no sign-up)                   |
| Jobs        | pg-boss (Postgres-backed) in a separate `worker` container             |
| Images      | sharp + heic-decode (iPhone HEIC), EXIF stripped from derivatives      |
| Email / SMS | Resend + React Email / SMSAPI.pl (opt-in); `console` drivers in dev    |
| PWA         | `app/manifest.ts` + hand-written `public/sw.js`                        |
| Hosting     | Single VPS shared with Fitak, Docker Compose, behind its edge Caddy    |
| Backups     | restic → Cloudflare R2, scheduled by supercronic                       |

Why Better Auth rather than Auth.js? Auth.js v5 never left beta and is now maintained by the Better Auth team. Why bookworm-slim rather than Alpine? sharp and argon2 ship reliable glibc prebuilt binaries.

## Local development

Requirements: Node.js 24+, pnpm (`corepack enable`), Docker.

```bash
pnpm install
cp .env.example .env              # defaults work for local dev
pnpm db:up                        # Postgres in Docker (set DEV_DB_PORT + DATABASE_URL if 5432 is taken)
pnpm db:migrate
pnpm db:seed                      # sample Polish data; prints a /g/<token> link per household
pnpm admin:create                 # create an admin account (interactive)
pnpm dev                          # http://localhost:3000, admin at /admin
pnpm worker                       # second terminal: background jobs
```

Emails and SMS are printed to the console (`EMAIL_DRIVER=console`, `SMS_DRIVER=console`), so nothing is ever sent from dev.

Quality checks (run both before committing):

```bash
pnpm lint && pnpm typecheck
```

Changing the schema: edit `src/db/schema/*`, run `pnpm db:generate --name <change>`, review the SQL in `src/db/migrations/`, then commit it.

## Deployment (on the server shared with Fitak)

This stack does not terminate TLS itself. It runs next to the Fitak stacks, whose edge Caddy (container `fitak-proxy`, from the Fitak repository) owns ports 80/443 and every certificate on the server. `wesele-app` joins the edge's `fitak-edge` network and publishes no port. `scripts/edge-site.sh install` gives the edge this app's site block, `docker/edge/wesele.caddy` with `DOMAIN` filled in, as a drop-in file in `/srv/edge-sites`. The Fitak repository is untouched by any of it.

Prerequisite: the Fitak edge is running on the server (`./devops.sh deploy edge` in the Fitak checkout creates the `fitak-edge` network and `/srv/edge-sites`). Step 1 is only needed once per server; skip what Fitak's setup already did.


### 1. Server basics

```bash
# as root, once
adduser deploy && usermod -aG sudo deploy
mkdir -p /home/deploy/.ssh && cp ~/.ssh/authorized_keys /home/deploy/.ssh/ && chown -R deploy: /home/deploy/.ssh
# /etc/ssh/sshd_config: PasswordAuthentication no, PermitRootLogin no → systemctl reload ssh

apt update && apt install -y unattended-upgrades ufw
dpkg-reconfigure -plow unattended-upgrades

ufw allow 22/tcp && ufw allow 80/tcp && ufw allow 443/tcp && ufw allow 443/udp
ufw enable
```

> Docker's published ports bypass ufw rules. That is fine here, because only the Fitak edge Caddy publishes ports (80/443); this stack publishes none and Postgres is never published.

Install Docker Engine and the Compose plugin from the [official instructions](https://docs.docker.com/engine/install/ubuntu/), then `usermod -aG docker deploy`.

### 2. DNS

Create `A` (and `AAAA` if the VPS has IPv6) records for the apex domain and `www`, both pointing to the VPS. The edge Caddy obtains certificates automatically on the first request once DNS resolves.

### 3. Email domain (Resend)

Add the domain in Resend and configure the **SPF, DKIM and DMARC** DNS records it shows. Without them, invitations and reminders will land in spam. `EMAIL_FROM` must use this domain (e.g. `Wesele <wesele@your-domain.pl>`).

### 4. First deploy

```bash
git clone <repo> wesele && cd wesele
cp .env.example .env
# edit .env: DOMAIN, APP_URL=https://<DOMAIN>, NODE_ENV=production,
# BETTER_AUTH_SECRET / GUEST_SESSION_SECRET (openssl rand -base64 32),
# EMAIL_DRIVER=resend + RESEND_API_KEY, SMS_* when ready, RESTIC_* + R2 keys.
openssl rand -hex 24 > secrets/postgres_password.txt   # must be URL-safe (hex)
chmod 600 .env secrets/postgres_password.txt

docker compose up -d --build
scripts/edge-site.sh install                                    # route DOMAIN (+ www) through the edge
docker compose run --rm wesele-app node dist/create-admin.mjs   # create the admin accounts
curl -fsS https://<DOMAIN>/api/health                           # {"status":"ok"}
```

If `/srv/edge-sites` is not writable by the deploy user: `sudo chown deploy: /srv/edge-sites`. `scripts/edge-site.sh remove` takes the domain off the edge again (the containers keep running).

**Moving an existing install behind the edge** (it used to run its own Caddy on 80/443): `git pull`, then `docker compose up -d --build --remove-orphans` (removes the old `caddy` and `app` containers; volumes are kept, and the old `wesele_caddy_*` volumes can be deleted afterwards), start the Fitak edge, and run `scripts/edge-site.sh install`.

`DATABASE_URL` in `.env` is ignored in production: the containers build it from `POSTGRES_*` and the secret file.

### 5. Updating

```bash
git pull
docker compose up -d --build      # migrate runs first; wesele-app and worker start after it succeeds
scripts/edge-site.sh install      # only if docker/edge/wesele.caddy or DOMAIN changed
docker image prune -f
```

### 6. Logs and status

```bash
docker compose ps
docker compose logs -f wesele-app worker
docker logs -f fitak-proxy        # the edge (TLS, routing) — shared with Fitak
```

## Backups (restic → Cloudflare R2)

The `backup` container dumps Postgres (`pg_dump -Fc`) and backs up the dump together with the uploads volume (mounted read-only) to an encrypted restic repository on R2. It then applies retention (48 hourly, 7 daily, 4 weekly, 6 monthly snapshots) and runs `restic check` weekly. The repository is initialized automatically on the first run.

Setup:

1. In Cloudflare R2, create a bucket and an API token with _Object Read & Write_ access scoped to that bucket.
2. In `.env`, set `RESTIC_REPOSITORY=s3:https://<ACCOUNT_ID>.r2.cloudflarestorage.com/<bucket>/restic`, plus `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` and a strong `RESTIC_PASSWORD`.
3. **Store `RESTIC_PASSWORD` outside the VPS** (password manager). Without it the backups cannot be decrypted.
4. Optional: set `BACKUP_HEALTHCHECK_URL` (e.g. healthchecks.io). It is pinged on success and `<url>/fail` on failure, so a missed or failed backup alerts you.

Schedule: `BACKUP_CRON` (default `0 3 * * *`, 03:00 Europe/Warsaw). After changing it, run `docker compose up -d backup`.

Run a backup now, or list snapshots. Always pass `-T`: with a TTY attached, the run can hang.

```bash
docker compose run -T --rm backup backup.sh
docker compose run -T --rm backup restic snapshots
```

### Restoring backups

```bash
docker compose stop wesele-app worker
docker compose run -T --rm -v wesele_uploads:/restore/uploads backup \
  restore.sh --yes [--snapshot <id>] [--db-only | --uploads-only]
docker compose start wesele-app worker
```

This restores the latest snapshot by default. The database is **dropped and recreated** from the dump, and uploads are copied back into the volume.

### How to test a restore

Do this once before the invitations go out, and again before the wedding day.

**Locally, against an S3-compatible server (SeaweedFS):**

```bash
docker compose -f docker-compose.dev.yml --profile backup up -d s3
docker network create fitak-edge 2>/dev/null || true     # the stack expects the edge network
docker compose -p wesele-test up -d wesele-app worker    # local prod-like stack
docker network connect wesele-test_default wesele-dev-s3-1
export B="docker compose -p wesele-test run -T --rm --no-deps \
  -e RESTIC_REPOSITORY=s3:http://wesele-dev-s3-1:8333/wesele-backup/restic \
  -e RESTIC_PASSWORD=test -e AWS_ACCESS_KEY_ID=x -e AWS_SECRET_ACCESS_KEY=x"
$B backup backup.sh                                       # 1. back up
docker compose -p wesele-test exec db psql -U wesele -c "delete from admin_users"   # 2. "lose" data
docker compose -p wesele-test stop wesele-app worker
$B -v wesele-test_uploads:/restore/uploads backup restore.sh --yes   # 3. restore
docker compose -p wesele-test start wesele-app worker     # 4. verify the data is back, then:
docker compose -p wesele-test down -v
```

**On a production-like copy:** start a throwaway VPS (or a local stack) with the same `.env` R2 credentials, run the restore against it, then log in to `/admin` and open a few photos. Never test a restore on the production VPS while guests are using it.

## Wedding-day checklist

- [ ] **Hourly backups:** set `BACKUP_CRON="0 * * * *"` the day before, run `docker compose up -d backup`, and revert after the poprawiny.
- [ ] Run one manual backup in the morning and confirm a new snapshot appears in `restic snapshots`.
- [ ] Uptime monitor (e.g. healthchecks.io / UptimeRobot) on `https://<DOMAIN>/api/health`, plus the backup healthcheck URL.
- [ ] Photo uploads: `photo_upload_enabled` on in `/admin/ustawienia`, `MAX_UPLOAD_MB` matches `request_body max_size` in `docker/edge/wesele.caddy`, worker running (`docker compose ps`), enough disk space (`df -h`).
- [ ] Table QR: generated from the current `table_qr_token`, printed, and tested on a phone at the venue.
- [ ] **Test-scan the printed invitation QR codes on paper** with an old Android and an iPhone, in dim light.
- [ ] Test-upload an iPhone HEIC photo and confirm it shows up in the gallery.
- [ ] "Gdzie siedzę?" enabled (`seating_visible`) once the seating plan is final.
- [ ] Phone number for problems on the info page; admin accounts logged in on both phones.
- [ ] Final guest list (`/admin/zaproszenia` → "Lista gości (CSV)": head counts per event, diets, allergies, tables) sent to the caterer and the venue.

## After the wedding (RODO)

- Send the thank-you email with the gallery link.
- Download all photo originals (`/admin/zdjecia` → ZIP).
- Run `pnpm data:purge` (in production: `docker compose run --rm wesele-app node dist/data-purge.mjs`) to see what would be anonymized, then again with `--apply` (flags: `--force`, `--originals`, `--crew`; see the script header).
