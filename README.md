# ⚡ SkillSwap — Peer-to-Peer Skill Exchange Platform

**SkillSwap** is a full-stack peer-to-peer knowledge and skill-sharing platform where community members trade what they know to learn what they desire. Using a time-banking **Skill Credits** economy, users can discover complementary matches, schedule 1-on-1 sessions, chat in real time, review each other, and level up without spending money.

---

## 🚀 Key Features

- **Smart Match Engine**: Matches users based on reciprocal skills (User A wants to learn what User B teaches, and vice versa) with quantified match score percentages.
- **Skill Credits Economy**: 
  - Every new member starts with **5 Skill Credits**.
  - Earn **+1 Credit** whenever you teach a verified 1-on-1 session.
  - Spend **1 Credit** to book a 30-minute session. Credits have no expiry.
  - Optional Razorpay top-ups add **5 credits for ₹99** when checkout is configured.
- **Real-Time Messaging**: Real-time 1-on-1 chat powered by **Socket.io** with live typing indicators and online/offline status tracking.
- **Session Scheduling**: Request a swap, then book, cancel, or complete a 1-on-1 session with direct video call link integration.
- **Community Ratings & Reviews**: Leave star ratings and written feedback after completed sessions to build community reputation and unlock Gold/Silver badges.
- **Admin Control Center**: Monitor platform analytics (active sessions, user counts, completion rates), manage user accounts (suspend/reinstate), and resolve moderation flags.
- **Responsive & Modern UI**: Built with Tailwind CSS, custom design tokens, micro-animations, toast notifications (`react-hot-toast`), and mobile-responsive layouts.

---

## 🛠️ Architecture & Tech Stack

### Client (`/client`)
- **React 19** + **Vite 8**
- **Tailwind CSS 3** (Custom design tokens, HSL colors, animations, responsive grid)
- **Zustand** (Persistent auth state & socket state)
- **React Router v7** (Protected routes, admin guards, and dynamic parameter routing)
- **Socket.io Client** (Bi-directional real-time communication)
- **Lucide React** (Modern iconography)
- **date-fns** & **react-hot-toast**

### Server (`/server`)
- **Node.js** + **Express.js** (ES Modules)
- **MongoDB** + **Mongoose** (Relational-style document schemas with indexing)
- **Socket.io** (Room-based instant messaging and notifications)
- **JWT Authentication** + **bcryptjs** (Password hashing & secure cookies/bearer tokens)
- **Express Rate Limiter** & **Helmet** (Security best practices)

---

## 📂 Project Structure

```
Skillswap/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar/          # Responsive navigation bar with notifications & balance
│   │   │   ├── Modal/           # Accessible animated dialog modal
│   │   │   └── Loader/          # Skeleton cards, page loaders, spinners
│   │   ├── pages/
│   │   │   ├── Landing/         # Public marketing page & feature showcase
│   │   │   ├── Login/           # Split-screen sign-in
│   │   │   ├── Register/        # Account creation with password strength meter
│   │   │   ├── Dashboard/       # Overview of upcoming sessions, stats & quick actions
│   │   │   ├── Discover/        # Skill catalog, category filters & peer search
│   │   │   ├── Matches/         # Algorithmic reciprocal match recommendations
│   │   │   ├── Requests/        # Incoming/outgoing swap requests management
│   │   │   ├── Sessions/        # Session schedule, calendar links, completion actions
│   │   │   ├── Messages/        # Socket.io real-time chat interface
│   │   │   ├── Notifications/   # In-app notifications feed
│   │   │   ├── Profile/         # Skill management, reviews, bio & exchange booking
│   │   │   ├── Credits/         # Time credits ledger & reputation badge tiers
│   │   │   └── Admin/           # Admin dashboard, user table & moderation reports
│   │   ├── services/
│   │   │   └── api.js           # Axios instance with auth interceptors
│   │   ├── store/
│   │   │   ├── useAuthStore.js  # Zustand auth store with localStorage persistence
│   │   │   └── useSocketStore.js# Socket.io connection and presence manager
│   │   ├── App.jsx              # Main router configuration & route guards
│   │   └── index.css            # Base stylesheet with design tokens & utilities
│   └── package.json
│
└── server/
    ├── src/
    │   ├── config/              # MongoDB connection & environment settings
    │   ├── controllers/         # Express controllers (auth, user, skill, match, session, message, admin)
    │   ├── middleware/          # Auth JWT verify, admin verification, error handling
    │   ├── models/              # Mongoose models (User, Skill, Request, Session, Message, Review, Report)
    │   ├── routes/              # Express API route declarations
    │   ├── sockets/             # Socket.io connection & event handlers
    │   ├── utils/               # Database seed script, meeting links, credit transactions
    │   ├── app.js               # Express app configuration & middleware
    │   └── server.js            # HTTP + Socket.io server bootstrap
    ├── .env.example             # Server configuration template
    └── package.json
```

---

## Quickstart

See the [setup and demo guide](BACKEND_SETUP_GUIDE.md) for the database configuration, full local setup, and suggested submission walkthrough.

After configuring `server/.env`, use two terminals from the project folder:

- Backend: `cd server`, `npm ci`, `npm run seed`, and `npm run dev`.
- Frontend: `cd client`, `npm ci`, and `npm run dev`.

Open [SkillSwap](http://localhost:5173). New member accounts begin with five Skill Credits. The optional admin account is created from credentials you supply locally.

---

## 🛡️ API Endpoints Summary

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register new user account |
| `POST` | `/api/auth/login` | Log in and receive JWT token |
| `GET` | `/api/auth/me` | Fetch authenticated user profile |
| `GET` | `/api/skills` | List all available skills & categories |
| `GET` | `/api/matches` | Get algorithmic complementary skill matches |
| `GET` | `/api/users` | Search and filter user profiles |
| `GET` | `/api/users/me/credits` | View recent credit activity |
| `POST` | `/api/requests` | Propose a skill swap request |
| `GET` | `/api/sessions` | List scheduled & completed swap sessions |
| `PATCH` | `/api/sessions/:id/complete`| Mark session complete & transfer skill credits |
| `GET` | `/api/messages/:id` | Fetch conversation message history |
| `GET` | `/api/admin/stats` | Admin platform analytics & metrics |
| `PATCH` | `/api/admin/users/:id/ban` | Suspend or reinstate user account |

---

## 📄 License
ISC License. Built for seamless peer-to-peer knowledge sharing.
