# SkillBarter — Project Structure

```
SkillBarter/
├── .github/
│   └── workflows/
│       └── ci.yml                ← GitHub Actions CI (backend, frontend, flask-service)
│
├── backend/                      ← Node.js + TypeScript + Express (Port 5000)
│   ├── src/
│   │   ├── config/
│   │   │   └── db.ts             ← MongoDB Atlas (Mongoose) connection
│   │   ├── middleware/
│   │   │   └── auth.ts           ← JWT authentication middleware
│   │   ├── models/               ← Mongoose schemas (8 collections)
│   │   │   ├── User.ts           ← Profile, roles, skillsOffered/Wanted, availability
│   │   │   ├── Wallet.ts         ← Credit balance & held-in-escrow totals
│   │   │   ├── Transaction.ts    ← Credit & swap ledger history
│   │   │   ├── Proposal.ts       ← Skill swap proposals (inbox/sent)
│   │   │   ├── Session.ts        ← Bookings, Meet link, 2/2 handshake & issue notes
│   │   │   ├── Escrow.ts         ← Locked session credits & release/refund state
│   │   │   ├── Rating.ts         ← 3-criteria post-session mentor reviews
│   │   │   └── Notification.ts   ← In-app notification bell alerts
│   │   ├── routes/               ← REST API endpoints
│   │   │   ├── auth.ts           ← /api/auth (register, login, forgot/reset password)
│   │   │   ├── skills.ts         ← /api/skills (profile, 12h AM/PM slots, session fee)
│   │   │   ├── users.ts          ← /api/users (directory search, filters & ratings)
│   │   │   ├── proposals.ts      ← /api/proposals (send, inbox/sent, accept/reject)
│   │   │   ├── sessions.ts       ← /api/sessions (book, handshake, cancel, meet, rate)
│   │   │   ├── wallet.ts         ← /api/wallet (balance, escrow, transactions)
│   │   │   └── notifications.ts  ← /api/notifications (list, mark read)
│   │   ├── utils/
│   │   │   └── mailer.ts         ← Nodemailer email alerts with HTML escaping
│   │   └── index.ts              ← Main Express server entry
│   ├── tests/
│   │   └── core.test.js          ← Automated backend unit tests
│   ├── .env.example              ← Environment template
│   ├── .eslintrc.json
│   ├── package.json
│   └── tsconfig.json
│
├── flask-service/                ← Python + Flask Skill Matching Engine (Port 5001)
│   ├── app.py                    ← /health & /match compatibility + direct swap scoring
│   ├── requirements.txt          ← flask, flask-cors
│   └── test_app.py               ← Automated Flask matching unit tests
│
└── frontend/                     ← React 18 + TypeScript + Tailwind CSS (Port 3000)
    ├── public/
    │   └── images/               ← auth-bg.jpg, logo-full.jpg, logo-wordmark.jpg
    ├── src/
    │   ├── api/
    │   │   └── axios.ts          ← Axios client with JWT interceptor
    │   ├── components/
    │   │   ├── Navbar.tsx        ← Navigation bar + 15s polling notification bell
    │   │   └── PasswordInput.tsx ← Password field with Show/Hide toggle
    │   ├── pages/                ← All 11 application screens
    │   │   ├── Landing.tsx       ← Public home & feature overview
    │   │   ├── Register.tsx      ← Account registration
    │   │   ├── Login.tsx         ← Account login
    │   │   ├── ForgotPassword.tsx← Password recovery screen
    │   │   ├── SkillProfile.tsx  ← Role, skills, 12h AM/PM availability & fee
    │   │   ├── Profile.tsx       ← Own & peer profiles, reviews & password edit
    │   │   ├── UserDirectory.tsx ← Smart directory, match % & direct swap search
    │   │   ├── SwapProposal.tsx  ← Proposal builder, Inbox & Sent tabs
    │   │   ├── BookSession.tsx   ← Mentor-locked fee & 0-SC swap booking
    │   │   ├── Wallet.tsx        ← SC balance, escrow summary & ledger
    │   │   └── Dashboard.tsx     ← Sessions, Meet links, 2/2 handshake, issue box & ratings
    │   ├── utils/
    │   │   └── time.ts           ← 12-hour AM/PM parser and formatter
    │   ├── App.tsx               ← Router & protected routes
    │   ├── index.css
    │   └── main.tsx
    ├── tests/
    │   └── validation.test.mjs   ← Automated frontend validation tests
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.ts
```
