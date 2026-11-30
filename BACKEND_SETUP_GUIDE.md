# SkillSwap setup and demo

## Prerequisites

- Node.js 22.12 or newer and npm.
- A MongoDB Atlas connection string or a local MongoDB replica set. Booking, cancellation, and credit settlement use multi-document transactions. [MongoDB transaction requirements](https://www.mongodb.com/docs/manual/core/transactions/)

## Start the backend

Run these commands in PowerShell from the project folder. The copy command preserves an existing local configuration.

```powershell
Set-Location server
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Open `server/.env` and set `MONGO_URI` to the database you want to use. Set `JWT_SECRET` to a random server-side value. To generate one for a new installation, run `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and copy its output into the file. Keep the file and the generated secret private. `CLIENT_URL` should be the exact frontend origin, with no path or trailing slash.

```powershell
npm run seed
npm run dev
```

The seed adds missing catalog skills and preserves existing skill IDs and user records. To create an admin for a fresh database, set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` before running seed. Use a unique password of at least 12 characters. If your database has the shared admin from an earlier version, sign in to that account and change its password in Profile before using the application with others.

Check the backend at [localhost:5000/api/health](http://localhost:5000/api/health).

## Start the frontend

Open a second PowerShell terminal in the project folder.

```powershell
Set-Location client
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). Vite uses local backend defaults. To point the client at another environment, copy `client/.env.example` to `client/.env` and set `VITE_API_URL` to the backend URL ending in `/api` and `VITE_SOCKET_URL` to the same backend origin without `/api`.

## Rehearse the submission demo

1. Register two member accounts in separate browser profiles or use an incognito window for the second account. Each new account starts with five available Skill Credits.
2. In each profile, pick complementary skills to teach and learn. Open Matches or Discover, send an exchange request, and accept it in the other account.
3. Open Messages and exchange a message. Book a session from the accepted request and confirm that one credit moves into escrow.
4. To demonstrate video, start the generated Jitsi room as the host, then join as the second participant. Jitsi requires the host to sign in to start a room. The generated link needs no SkillSwap API key. If the sign-in does not open inside the embedded room, use **Open in Tab**. [Jitsi host authentication](https://jitsi.org/blog/authentication-on-meet-jit-si/)
5. Confirm session completion as the learner, check that the teacher gained a credit, and leave a review.

## Hosting

Build the client with `npm run build` from `client`. Serve `client/dist` with a fallback to `index.html` for app routes. Run `npm start` from `server` on a Node host that supports WebSocket connections. Set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL` in the backend environment. Set both `VITE_` URLs before building the client. If you use Atlas, allow the backend host to access the cluster and grant its database user access to the SkillSwap database.

The current app uses MongoDB and JWT for its backend. Public Jitsi rooms are link-based. In-app notifications, messaging, credits, and reviews require no additional service keys.

## Credit top-ups

New bookings last 30 minutes and cost one Skill Credit. Existing bookings keep their scheduled times and the original one-credit charge. New accounts still start with five credits. Earned and purchased credits have no expiry. A cancelled booking returns the credit to the SkillSwap balance.

The initial pack is five credits for ₹99 INR. The server sets the price, creates every order, and adds credits only after a captured payment is verified. A duplicate checkout confirmation or webhook will return the existing result without adding credits again.

Checkout stays disabled until Razorpay credentials are configured. For a rehearsal:

1. Use Razorpay **Test Mode** and point SkillSwap at a separate test database. Test transactions add credits to whichever database the server uses.
2. Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET in the server environment. Keep the key secret and webhook secret on the server. Keep CREDIT_PAYMENTS_LIVE=false.
3. Turn on automatic capture in Razorpay. For webhook testing, expose the backend on a reachable HTTPS URL and register https://YOUR-API/api/credits/webhook for the payment.captured event. Set the webhook secret to the same value in Razorpay and the server.
4. Restart the backend, sign in to SkillSwap, and open Credits. Use Razorpay’s test payment details and confirm that the order, balance, and credit history update. The browser verifies a completed checkout immediately and the signed webhook covers delayed capture or a closed browser.

[Razorpay test mode and payment verification](https://razorpay.com/blog/payment-gateway-testing)

Before taking real payments, complete Razorpay merchant activation, test the hosted checkout and webhook, and establish how purchase refunds and chargebacks will be handled in the SkillSwap credit ledger. Booking cancellations return credits, while payment refunds are a separate process. Live keys also require CREDIT_PAYMENTS_LIVE=true. Switch to a separate production database and credentials before enabling live checkout.
