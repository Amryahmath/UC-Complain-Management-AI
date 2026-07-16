# UC Kinniya — Complaint Management System

A complaint management portal for **Urban Council Kinniya**, Trincomalee District, Sri Lanka.
Citizens report a problem, Gemini routes it to the right department and sets a priority, the
department assigns a worker, and everyone can follow the complaint through to closure.

## Stack

| Layer | Choice |
| --- | --- |
| Frontend | React 18 + Vite, Tailwind CSS v4, Recharts, Lucide |
| Backend | Node.js + Express 4 |
| Database | PostgreSQL + Prisma |
| Auth | JWT + bcrypt |
| AI | Google Gemini (`@google/genai`) |
| Email | Nodemailer |
| Uploads | Local disk (`/uploads`), S3-ready |

## Layout

```
uc-kinniya-cms/
├── apps/
│   ├── client/          React app (Vite)
│   │   └── src/
│   │       ├── components/   ui/, layout/, landing/, dashboard/, chatbot/
│   │       ├── pages/        auth/, citizen/, department/, admin/, shared/
│   │       ├── context/      AuthContext, ThemeContext
│   │       ├── hooks/        useApi, useInView, useCountUp, useDebounce
│   │       └── lib/          api, utils, roles
│   └── server/          Express API
│       └── src/
│           ├── routes/       auth, complaints, departments, workers,
│           │                 notifications, dashboard, users, chatbot,
│           │                 content, public
│           ├── services/     gemini, email, notifications, complaints
│           ├── middleware/   auth, upload, error
│           └── lib/          env, prisma, http, tokens
├── packages/shared/     Enums and constants shared by both apps
├── prisma/              schema.prisma, migrations, seed.js
└── uploads/             Uploaded complaint images (git-ignored)
```

## Getting started

**Requirements:** Node 20+, PostgreSQL 14+.

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env
# Set DATABASE_URL and JWT_SECRET at minimum.
# Generate a secret: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 3. Create the schema
npx prisma migrate deploy     # applies prisma/migrations
npx prisma generate

# 4. Seed the Super Admin, departments and demo content
npm run db:seed

# 5. Run both apps
npm run dev                   # client :5173, server :4000
```

The client proxies `/api` and `/uploads` to the server in development, so open
**http://localhost:5173** only.

### Seeded accounts

| Role | Credentials |
| --- | --- |
| Super Admin | `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` from `.env` |
| Departments | usernames `public_health`, `engineering`, `waste_management`, `roads`, `water_supply`, `street_lighting` — password `Department@123` |

Citizens register themselves at `/register`.

> **Change the seeded passwords before deploying.** The Super Admin cannot register
> through the API by design, and departments are only ever created by the Super Admin.

## Environment

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `JWT_SECRET` | yes | Long random string |
| `JWT_EXPIRES_IN` | no | Default `7d` |
| `PORT` / `CLIENT_URL` | no | Default `4000` / `http://localhost:5173` |
| `GEMINI_API_KEY` | no | **Blank ⇒ AI degrades gracefully** (see below) |
| `GEMINI_MODEL` | no | Default `gemini-2.5-flash` |
| `SMTP_*`, `MAIL_FROM` | no | **Blank `SMTP_HOST` ⇒ emails print to the console** |
| `UPLOAD_DIR` | no | Default `uploads` |

Both AI and email are optional on purpose: the whole app runs without credentials,
which keeps local development and first-run demos working.

## How it works

### Roles

- **Super Admin** — seeded, never registers. Manages departments, users, site
  content and settings; sees every complaint and all analytics.
- **Department** — created by the Super Admin, signs in with a username. Sees only
  its own queue, manages its workers, assigns and updates complaints.
- **Citizen** — self-registers. Submits complaints, tracks them, comments, and
  closes them once resolved.

Departments live in their own table, so a JWT carries a role that resolves against
either `User` (SUPER_ADMIN / CITIZEN) or `Department` (DEPARTMENT).

### Complaint lifecycle

```
SUBMITTED ──▶ ASSIGNED ──▶ IN_PROGRESS ──▶ RESOLVED ──▶ CLOSED
     └──────────────────────────────────────────▶ REJECTED
```

1. A citizen submits a title, description, category, location and up to 5 images.
2. Gemini reads the text **and the photos** and returns a department, a priority
   (LOW/MEDIUM/HIGH/CRITICAL), a one-line reason and a confidence score. This is
   stored in `AIAnalysis` and the complaint is routed immediately.
3. The department reviews the recommendation and can override the department or
   priority; the override is recorded and reported in Analytics.
4. Assigning a worker sets **ASSIGNED** and emails the worker the complaint ID,
   location, priority, description and a login link.
5. The department moves the complaint to IN_PROGRESS and then RESOLVED.
6. The citizen confirms and closes it.

Every step writes a `ComplaintHistory` row, which is what the citizen-facing
timeline renders.

> **Note on one spec detail:** the brief says assigning a worker moves the status
> straight from Submitted to In Progress, but it also lists `Assigned` as a status
> and asks for an "Assigned" counter on the department dashboard. Those conflict —
> the jump would leave `ASSIGNED` permanently unused. Assignment therefore sets
> `ASSIGNED`, and the department marks work as `IN_PROGRESS` when it actually
> starts, which keeps the timeline and the dashboard counters meaningful.

### AI degradation

`analyzeComplaint()` never throws. With no API key, an API error, or an
unrecognised department in the response, it falls back to keyword rules that map
the citizen's category to a department and scan for danger words. A complaint is
never blocked by an AI outage, and a human reviews the routing either way.

The chatbot answers from a system prompt containing council facts (hours, address,
phone, departments, how to report). If Gemini is unavailable it replies with the
office phone number instead of an error.

## Security

- bcrypt (cost 12) password hashing; `passwordHash` is never selected into a response.
- JWT with the account re-read per request, so deactivating a user takes effect immediately.
- Role middleware plus **query-level scoping** — a citizen's complaint lookup is
  filtered by `citizenId`, so another user's complaint reads as 404 rather than 403.
- Zod validation on every write.
- Rate limiting: 300/15min globally, 20/15min on auth, 20/5min on the chatbot.
- Uploads: MIME allow-list, 5MB × 5 cap, randomised filenames (no client path is trusted).
- Helmet, CORS pinned to `CLIENT_URL`, Prisma parameterised queries.
- Login and forgot-password responses are identical whether or not the account exists.

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Client + server together |
| `npm run dev:client` / `dev:server` | One at a time |
| `npm run build` | Production client build |
| `npm run db:migrate` | Create a migration (dev) |
| `npm run db:seed` | Seed admin, departments, demo content |
| `npm run db:studio` | Prisma Studio |

## Built to extend

- **S3** — swap `middleware/upload.js` and the `/uploads` static mount; nothing else reads disk.
- **Multilingual (Sinhala/Tamil/English)** — the chatbot already replies in the language it is asked in.
- **SMS / push** — `services/notifications.js` is the single fan-out point.
- **Audit logs** — `ComplaintHistory` is already an append-only actor trail.
- **PDF / Excel export** — CSV export lives in `dashboard.routes.js` alongside where these would go.
