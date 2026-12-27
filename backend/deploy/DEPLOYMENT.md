# Production deployment

This project is prepared for a single-origin Laravel + React deployment. Configure the web server document root to `backend/public`; Laravel serves the SPA shell from `backend/public/app.html` and handles `/api`, `/sanctum`, and SPA routes.

## Before the first deployment

1. Create the production PostgreSQL database and a least-privilege database account.
2. Copy `.env.production.example` to `.env` on the server. Set the real HTTPS domain, database credentials, and a reachable `ACTIVE_PROJECTS_API_URL` and token. Never copy the local `.env` to production.
3. Generate `APP_KEY` once with `php artisan key:generate`. Keep it secret and persistent; it also decrypts encrypted email settings.
4. Ensure PHP 8.3+ and the extensions in `backend/README.md`, Node 20.19+ or 22.12+, Composer 2, and PostgreSQL are installed.
5. Back up the database before the first schema change or every later migration.

## Deploy

Run `bash backend/deploy/deploy-production.sh` from the repository checkout. It installs production Composer dependencies, builds the React frontend, runs incremental migrations, publishes the frontend shell/assets, and warms Laravel caches. It does not reset or seed the database.

After the first migration, create the first administrator through a hidden password prompt:

```bash
cd backend
php artisan hcm:create-admin
```

Then log in, open **Pengaturan System → Email Broadcast**, and save/test the production Gmail sender. The App Password is encrypted in the production database. Local encrypted settings do not transfer between environments unless the same `APP_KEY` is used; enter the sender through the admin page on production.

## Keep background work running

Copy `tekber-hcm-queue.service.example` to `/etc/systemd/system/tekber-hcm-queue.service`, then replace `www-data` and `/var/www/tekber-hcm/backend` with the CloudPanel site user and absolute checkout path. Reload systemd and start the service:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now tekber-hcm-queue
sudo systemctl status tekber-hcm-queue
```

The service restarts workers automatically; Laravel jobs retry three times and failed jobs remain available for review.

Run Laravel's scheduler once per minute using the server's cron:

```cron
* * * * * cd /var/www/tekber-hcm/backend && /usr/bin/php artisan schedule:run >> /var/log/tekber-hcm-scheduler.log 2>&1
```

## Verify after deployment

- `https://hcm.example.com/up` returns HTTP 200.
- `php artisan migrate:status` shows all migrations as ran.
- `systemctl status tekber-hcm-queue` shows the queue worker active.
- Log in with the bootstrapped admin and check employee directory, roles, and email broadcast settings.
- Publish a controlled announcement to a test recipient and confirm both the queue result and mailbox placement.

Keep `APP_DEBUG=false`, use HTTPS, restrict database access to the application host, and ensure the web process can write to `storage` and `bootstrap/cache`. Laravel's deployment optimization commands are included in the deploy script.
