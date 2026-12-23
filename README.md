# SkillBarter

Peer-to-peer collaborative knowledge exchange platform. Users teach what they know, learn what they want, and exchange knowledge using Skill Credits (SC) or direct 0-SC reciprocal skill swaps instead of money.

## Features

All 7 core modules are implemented and integrated:
- **Authentication & Recovery**: Register, Login, Show/Hide password toggle, JWT authentication, bcrypt hashing, Forgot Password & Change Password flows
- **Skill Profiling & Availability**: Mentor, Learner, and PeerSwapper roles; skills offered/wanted, proficiency, 12-hour AM/PM availability slots, bio, and mentor-configured session fee
- **Smart Directory & Python Flask Matching**: Search & role filtering, compatibility percentage scoring, and direct reciprocal swap detection (`flask-service/` on port `5001`)
- **Skill Swap Proposals**: Send swap requests with recipient dropdown, Inbox/Sent tabs, Accept/Reject actions, email + bell notifications, and 0-SC direct swap booking
- **Session Booking & Automated Escrow**: Mentor-locked credit fee, instant escrow hold (`Escrow`), 2/2 mutual completion handshake, cancellation & full escrow refund, Meet link sharing for mentors & peer swappers, and a session issue/reschedule message box
- **Skill Credit Wallet**: Starting balance of 50 SC, live available vs. held-in-escrow breakdown, and complete credit transaction ledger
- **Ratings & Notifications**: 3-criteria post-session mentor reviews (`Rating`) and real-time in-app notification bell + Nodemailer email alerts

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, React Router, Axios |
| Backend | Node.js, Express, TypeScript, Mongoose |
| Matching Engine | Python 3, Flask, Flask-CORS |
| Database | MongoDB Atlas (Cloud NoSQL) |
| Auth & Email | JWT, bcryptjs, Nodemailer |
| Testing & CI | Node Test Runner, Python `unittest`, GitHub Actions |

## Project Structure

```
SkillBarter/
├── .github/workflows/
│   └── ci.yml                      # CI pipeline (backend, frontend, flask-service)
├── backend/
│   ├── src/
│   │   ├── config/db.ts            # MongoDB Atlas (Mongoose) connection
│   │   ├── middleware/auth.ts      # JWT auth middleware
│   │   ├── models/                 # User, Wallet, Transaction, Session, Escrow, Proposal, Rating, Notification
│   │   ├── routes/                 # auth, skills, users, proposals, sessions, wallet, notifications
│   │   ├── utils/mailer.ts         # Nodemailer email alert helper
│   │   └── index.ts                # Express server entry (port 5000)
│   └── tests/
│       └── core.test.js            # Automated backend unit tests
├── flask-service/
│   ├── app.py                      # Flask skill compatibility & swap matching API (port 5001)
│   ├── requirements.txt            # Flask & flask-cors dependencies
│   └── test_app.py                 # Automated Flask matching unit tests
└── frontend/
    ├── public/images/              # Brand logo, wordmark, and auth backdrop
    ├── src/
    │   ├── api/axios.ts            # Axios client with JWT interceptor
    │   ├── components/             # Navbar (bell notifications), PasswordInput, ProtectedRoute
    │   ├── pages/                  # Landing, Register, Login, ForgotPassword, SkillProfile, Profile,
    │   │                           # UserDirectory, SwapProposal, BookSession, Wallet, Dashboard
    │   ├── utils/time.ts           # 12-hour AM/PM time helpers
    │   ├── App.tsx                 # Routes & protected layout
    │   └── main.tsx
    └── tests/
        └── validation.test.mjs     # Automated frontend validation tests
```

## Getting Started

### Prerequisites
- Node.js 18+
- Python 3.10+
- A free MongoDB Atlas account & cluster (`https://cloud.mongodb.com`)

### 1. Clone

```bash
git clone https://github.com/prasad-webdev/SkillBarter.git
cd SkillBarter
```

### 2. Backend (Port `5000`)

```bash
cd backend
npm install
```

Create `.env` from the template:

```powershell
Copy-Item .env.example .env
```

Fill in `.env`:

```env
MONGODB_URI="mongodb+srv://<username>:<password>@<cluster>.mongodb.net/skillbarter?retryWrites=true&w=majority"
JWT_SECRET="a long random secret"
PORT=5000
NODE_ENV=development
```

Start the backend server:

```bash
npm run dev
```

Verify health: `http://localhost:5000/api/health`

### 3. Python Flask Matching Microservice (Port `5001`)

```bash
cd flask-service
pip install -r requirements.txt
python app.py
```

Verify health: `http://localhost:5001/health`

### 4. Frontend (Port `3000`)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. Requests to `/api` are proxied to the Express backend on port `5000`.

## Running Automated Tests

```bash
# Backend TypeScript build + unit tests
cd backend && npm test

# Frontend TypeScript build + validation tests
cd frontend && npm run build && npm test

# Python Flask compatibility engine tests
cd flask-service && python -m unittest discover -s . -p "test_*.py" -v
```

## API Overview

| Service | Method | Endpoint | Description | Auth |
|---|---|---|---|---|
| Backend | POST | `/api/auth/register` | Create account (starts with 50 SC) | No |
| Backend | POST | `/api/auth/login` | Login and receive JWT | No |
| Backend | POST | `/api/skills/profile` | Save skill profile, AM/PM slots & fee | Yes |
| Backend | GET | `/api/users` | Directory (`?search=` and `?role=`) | Yes |
| Backend | GET / POST | `/api/proposals` | List received/sent or send swap proposal | Yes |
| Backend | PATCH | `/api/proposals/:id` | Accept or reject a swap proposal | Yes |
| Backend | GET / POST | `/api/sessions` | List sessions or book session (escrow hold) | Yes |
| Backend | PATCH | `/api/sessions/:id/complete` | Mutual 2/2 completion & escrow payout | Yes |
| Backend | GET | `/api/wallet` | Credit balance, escrow hold & ledger | Yes |
| Backend | GET | `/api/notifications` | List notifications | Yes |
| Flask | GET | `/health` | Matching microservice health check | No |
| Flask | POST | `/match` | Score compatibility & detect direct swaps | No |

Protected backend routes require `Authorization: Bearer <token>`.

## Database Models

`User` (with embedded `skillsOffered`, `skillsWanted`, `availability`), `Wallet`, `Transaction`, `Proposal`, `Session`, `Escrow`, `Rating`, and `Notification`.

## Scripts

- **Backend (`backend/`):** `npm run dev`, `npm run build`, `npm start`, `npm test`
- **Frontend (`frontend/`):** `npm run dev`, `npm run build`, `npm run preview`, `npm test`
- **Flask (`flask-service/`):** `python app.py`, `python -m unittest discover -s . -p "test_*.py" -v`

## Git Workflow

- `main` is always production-stable; `dev` is the integration branch
- Contributors work on feature/member branches (`Prasad`, `Pranav`) and merge via Pull Requests
- Never commit `.env` or `__pycache__/`

## Authors

- **Prasad Devidas Bairagi** (2601008) — [GitHub](https://github.com/prasad-webdev)
- **Pranav Shivdas Hasnale** (2601074) — [GitHub](https://github.com/hasnalepranav)
- MES IMCC, Pune (FY MCA)
