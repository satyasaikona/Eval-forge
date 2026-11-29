# EvalForge — AI Application Testing & Evaluation Platform

EvalForge is a full-stack AI QA and prompt evaluation platform built with **React, Tailwind CSS, Node.js, Express, PostgreSQL, Prisma, Redis/BullMQ, and Google Gemini (`@google/genai`)**.

## Features
- **Authentication & RBAC:** HTTP-only JWT cookies, `bcryptjs` password hashing, Developer & Admin roles.
- **Project Management:** Organize AI applications, prompts, test cases, and runs with strict ownership checks.
- **Immutable Prompt Version Control:** Every edit creates a new version (`v1`, `v2`, ...), with line diffs and restore-as-new-version.
- **Test Case Management:** Categorized test suites, deterministic rules (`mustContain`, `mustNotContain`, `maxLength`, JSON format), and CSV bulk import.
- **Hybrid Evaluation Engine:** Objective deterministic checks + structured Gemini JSON rubric evaluation + human review overrides.
- **Asynchronous Batch Processing:** BullMQ + Redis worker with retries and idempotency (plus in-process async fallback if Redis is omitted in local dev).
- **A/B Prompt Comparison:** Execute the same test suite against two versions and detect **Improved**, **Regressed**, **Unchanged**, and **Needs Review** cases.
- **Analytics & Reports:** Real PostgreSQL aggregations with Recharts visualizations and downloadable **PDF** & **CSV** reports.
- **Encrypted Settings:** AES-256-GCM encryption at rest for user-provided Gemini API keys.

---

## Local Setup

### 1. Prerequisites
- Node.js v20+
- PostgreSQL (local or Neon/Supabase)
- Redis (local/Docker or Upstash — optional in local dev, required for BullMQ worker)
- Google Gemini API Key ([Google AI Studio](https://aistudio.google.com/apikey))

### 2. Configure Environment Variables
Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`, then set:
- `DATABASE_URL` (PostgreSQL connection string)
- `REDIS_URL` (Redis connection string, if using BullMQ worker)
- `JWT_SECRET` (random 32+ char string)
- `ENCRYPTION_KEY` (64-char hex string for AES-256-GCM)
- `GEMINI_API_KEY` (optional fallback key; users can also save their own encrypted key in Settings)

### 3. Run Database Migrations & Start Services
```bash
# Backend
cd server
npm install
npx prisma migrate dev --name init
npm run dev

# Optional: BullMQ Worker (in a second terminal when REDIS_URL is set)
cd server
npm run worker

# Frontend (in another terminal)
cd client
npm install
npm run dev
```

---

## Production Deployment (Phase 14 Guide)
- **Frontend (`client/`):** Deploy to **Vercel**. Set `VITE_API_URL=https://your-api-domain.com/api/v1`.
- **Backend API (`server/`):** Deploy to **Render** or **Railway** with `npm start` (`node src/server.js`) and run `npx prisma migrate deploy` as the build/release command.
- **Background Worker (`server/`):** Deploy a second worker service on Render/Railway running `npm run start:worker` (`node src/worker.js`) connected to the same PostgreSQL and Redis instances.
- **Database & Redis:** Managed PostgreSQL (Neon/Supabase/Render) and managed Redis (Upstash/Render). Set `NODE_ENV=production` and `CLIENT_URL=https://your-vercel-app.vercel.app`.
