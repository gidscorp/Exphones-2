# Deploying Exphones (go live)

## 1. Pick a host
Any host that runs Node 22.13+ and gives you a **persistent disk** works (Render, Railway, Fly.io, a VPS). The easiest is Docker: the included `Dockerfile` builds everything.
Mount the persistent disk at `/data` (the Dockerfile already points the database, uploads and backups there).

## 2. Environment variables (see `.env.example`)
Required: `NODE_ENV=production`, `ADMIN_PASSWORD` (8+ characters, the app refuses to start with the default), `BASE_URL` (your https address).
Set `FORCE_HTTPS=1` and `TRUST_PROXY=1` when the host provides HTTPS.
HTTPS on a VPS: put Caddy or Nginx in front (Caddy gets certificates automatically: `your-domain.com { reverse_proxy localhost:3000 }`).

## 3. Online payments (Flutterwave: mobile money + cards)
1. Create a Flutterwave account and copy the **Secret key** into `FLW_SECRET_KEY` (start with the test key).
2. In Dashboard > Settings > Webhooks set the URL to `https://your-domain.com/api/pay/webhook` and a **Secret hash**; put the same value in `FLW_WEBHOOK_HASH`.
3. In the admin Settings page set your **currency code** (for example `UGX`) and symbol.
4. Place a test order with "Pay online". Switch to the live key only after a full test.
Without a key, the store only offers pay on delivery. For testing without Flutterwave, set `DEMO_PAYMENTS=1` (simulated payments, never use in production).
Orders awaiting payment are cancelled and their stock returned after 60 minutes.

## 4. Email and SMS
Email: set `SMTP_HOST/PORT/USER/PASS/FROM` (Brevo, Mailgun, Gmail app password, etc.) and `ADMIN_EMAIL` for new-order alerts.
SMS: create an Africa's Talking account, set `AT_USERNAME`, `AT_API_KEY` and `SMS_COUNTRY_CODE` (e.g. `+256`).
Customers get order confirmation, status updates and password-reset emails; SMS is sent for orders and status changes.

## 5. Backups
The server backs up the database daily into `BACKUP_DIR` (last 14 kept). Admin > Settings > Download database backup gives you a copy any time.
Also back up the `/data/uploads` folder (product images). To restore, stop the app and put the `.db` file back as `DB_PATH`.

## 6. Before you hand over to a client
Run `npm test`, place a real test order end to end (payment, email, tracking), and change the admin password.
