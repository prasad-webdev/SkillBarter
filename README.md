# SkillBarter

Peer-to-peer collaborative knowledge exchange platform. Users teach what they know, learn what they want, and pay with skill credits instead of money.

## Features

**Working now**
- Register and login with JWT authentication and password hashing
- Role selection: Mentor, Learner or PeerSwapper
- Skill profile: skills offered, skills wanted, proficiency, availability, bio and links
- User directory with search and role filter
- Session booking with credits held in escrow
- Wallet with transaction history (new users start with 50 credits)
- In-app notifications (list, mark one or all as read)

**Planned**
- User directory, swap proposal, booking, wallet and dashboard screens
- Proposal (skill swap request) API
- Session completion and escrow release

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, React Router, Axios |
| Backend | Node.js, Express, TypeScript, Mongoose |
| Database | MongoDB Atlas (Cloud NoSQL) |
| Auth | JWT + bcryptjs |

## Project Structure

```
SkillBarter/
├── backend/
│   └── src/
│       ├── config/db.ts          # MongoDB Atlas (Mongoose) connection
│       ├── middleware/auth.ts    # JWT middleware
│       ├── models/               # Mongoose schemas (User, Wallet, Transaction, Session, Escrow, Proposal, Notification)
│       ├── routes/               # auth, skills, users, sessions, wallet, proposals, notifications
│       └── index.ts              # server entry
├── frontend/
│   └── src/
│       ├── api/axios.ts          # Axios instance with token
│       ├── pages/                # Register, Login, SkillProfile, Dashboard, UserDirectory, BookSession, SwapProposal, Wallet
│       ├── App.tsx               # routes + protected routes
│       └── main.tsx
└── docs/                         # structure notes and UI mockups
```

## Getting Started

### Prerequisites
- Node.js 18+
- A free MongoDB Atlas account & cluster (https://cloud.mongodb.com)

### 1. Clone

```bash
git clone https://github.com/prasad-webdev/SkillBarter.git
cd SkillBarter
```

### 2. Backend

```bash
cd backend
npm install
```

Create the env file from the template:

```bash
# PowerShell
Copy-Item .env.example .env
```

Fill in `.env`:

```
MONGODB_URI="mongodb+srv://<username>:<password>@<cluster>.mongodb.net/skillbarter?retryWrites=true&w=majority"
JWT_SECRET="a long random secret"
PORT=5000
NODE_ENV=development
```

Start the backend server:

```bash
npm run dev
```

Check that it works: http://localhost:5000/api/health

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. Requests to `/api` are proxied to the backend on port 5000.

## API Overview

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Create account | No |
| POST | `/api/auth/login` | Login, returns JWT | No |
| POST | `/api/skills/profile` | Save skill profile | Yes |
| GET | `/api/users` | Directory (`?search=` and `?role=`) | Yes |
| POST | `/api/sessions` | Book a session (credits held in escrow) | Yes |
| GET | `/api/wallet` | Balance and recent transactions | Yes |
| GET | `/api/notifications` | List notifications | Yes |
| PATCH | `/api/notifications/:id/read` | Mark one as read | Yes |
| PATCH | `/api/notifications/read-all` | Mark all as read | Yes |
| GET | `/api/health` | Health check | No |

Protected routes need the header `Authorization: Bearer <token>`.

## Database Models

User (with embedded `skillsOffered`, `skillsWanted`, `availability`), Wallet, Transaction, Session, Escrow, Proposal, Notification.

## Scripts

**Backend:** `npm run dev`, `npm run build`, `npm start`

**Frontend:** `npm run dev`, `npm run build`, `npm run preview`

## Git Workflow

- `main` is always stable
- Each feature gets its own branch: `feature/<name>`, fixes use `fix/<name>`
- Merge through Pull Requests
- Never commit `.env`

## Author


Prasad Bairagi, [GitHub](https://github.com/prasad-webdev)
Pranav Hasnale, [GitHub](https://github.com/hasnalepranav)
