# SkillSwap

SkillSwap is a peer-to-peer learning app. Teach someone a skill you know, earn a credit, and spend it on a session with another member. For example, you can teach Excel to one person and use the credit to learn JavaScript from someone else.

**[Try the live app](https://skillswap-ayush-raj.vercel.app/)** · **[Set up locally](#run-locally)** · **[Share feedback](https://github.com/Ayush0425/skillswap/issues)**

## Take a look

![SkillSwap homepage introducing peer-to-peer skill exchange](./skillswap-home.png)

![Sent exchanges showing one completed session with a follow-up booking button and one scheduled session](./skillswap-requests.png)

The Requests screenshot uses fictional demo accounts.

## Try the exchange flow

1. Create an account and add skills you can teach and skills you want to learn.
2. Open Matches to find people whose skills complement yours. Send an exchange request.
3. Once the request is accepted, open a chat or book a 30-minute session. New accounts get five credits, and booking holds one available learner credit.
4. Join with the session's Jitsi link. Confirm completion to settle the credit, then leave a review or book a separate follow-up from Requests.

Two accounts are needed to try both sides. A regular browser window and a private window let you test on one device.

## What the app does

- **Skill matching.** Ranks peers by skills offered and wanted, availability overlap, rating, and shared language.
- **Booking and credits.** Uses MongoDB transactions to keep credit holds, refunds, and settlements consistent. A completed exchange stays in history, and the same request can be used to book a follow-up.
- **Messaging.** Uses Socket.IO for live chat, typing indicators, and presence. MongoDB stores conversation history.
- **Video and reviews.** Opens a Jitsi room for the session and lets participants review each other after completion.

The public Jitsi embed is meant for demos. **Open in Tab** opens the meeting directly with the provider. The exchange flow works with earned credits. Razorpay checkout is optional and needs separate configuration.

## Stack

| Layer | Tools |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, Zustand |
| Backend | Node.js, Express, Socket.IO, JWT |
| Data | MongoDB, Mongoose |
| Deployment | Vercel frontend, Render API, MongoDB Atlas |

## Run locally

Use Node.js **22.12+**, npm, and MongoDB Atlas or a local MongoDB replica set. Booking and credit settlement use multi-document transactions.

Clone the repository, then copy [server/.env.example](server/.env.example) to `server/.env`. Fill in `MONGO_URI` and set a strong `JWT_SECRET`. Copy [client/.env.example](client/.env.example) to `client/.env` to use the local API and socket defaults.

In the first terminal, from the repository root:

```bash
cd server
npm ci
npm run seed
npm run dev
```

In a second terminal, from the repository root:

```bash
cd client
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). The seed populates the skill catalog. See the [backend setup guide](BACKEND_SETUP_GUIDE.md) for the database, optional admin setup, and deployment configuration.

## Credits

Built by Ayush Raj and Arjun Jangid as a BCA major project at JECRC University.
