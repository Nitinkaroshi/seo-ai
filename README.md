# SEO-AI

> AI co-pilot for off-page SEO. Discover, score, and execute backlink opportunities — without spam.

[![Node](https://img.shields.io/badge/node-%3E%3D18.17-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License](https://img.shields.io/badge/license-AGPL--3.0-blue)](LICENSE)
[![Stack](https://img.shields.io/badge/stack-Express%20%7C%20Mongo%20%7C%20Redis%20%7C%20Playwright-555)]()
[![AI](https://img.shields.io/badge/ai-OpenAI%20%7C%20Anthropic%20%7C%20Gemini-7b3fe4)]()

SEO-AI is a production-grade backend + dashboard that automates the **discovery, scoring, and outreach drafting** stages of off-page SEO — while keeping a human in the loop for everything that gets sent. No PBNs, no auto-submissions, no captcha bypass. Aligned with Google's webmaster guidelines.

---

## Open source promise

SEO-AI is open source under the **AGPL-3.0**. That means the entire engine — agents, scorer, queue workers, scraping, AI provider router, scoring, multi-tenant API — is free forever for individuals and companies to **use, study, modify, and self-host**.

**What stays free forever (this repo):**
- The full backend engine + dashboard
- Every AI agent (Research, Classification, Content, Strategy, Action, Competitor)
- Bring-your-own AI keys (OpenAI / Anthropic / Gemini)
- Bring-your-own SerpAPI key
- The full Stripe billing module (you can run a paid SaaS off this codebase yourself, if you comply with the AGPL)
- All future bug fixes and feature improvements

**What may live only in the hosted product later:**
- Managed cloud infrastructure (we host it, you don't have to run Mongo/Redis/Playwright)
- Team workspaces / multi-seat per tenant
- Premium support + SLA
- Pre-paid AI quota at bulk pricing
- Possibly: enterprise SSO/SAML, audit log compliance exports

**Why AGPL and not MIT?** AGPL prevents large cloud vendors from running a hosted version of SEO-AI as a service against us without contributing back. MIT would let anyone fork the repo, brand it, and resell it without ever sharing improvements. AGPL is a fair compromise: real users keep all the freedom, freeloading commercial clones don't.

If your organization can't comply with AGPL but you'd like to use SEO-AI commercially, [open an issue](https://github.com/Nitinkaroshi/seo-ai/issues) — we're open to commercial licensing for specific cases.

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for how to contribute and the contributor terms.

---

## Why SEO-AI?

Off-page SEO is the slowest, most manual part of growing organic traffic. Tools tell you what backlinks competitors have; **none of them tell you what to do next**.

SEO-AI closes the loop:

1. Pulls real SERP data for your keywords (via SerpAPI).
2. Scores each candidate domain on relevance, authority, and spam risk.
3. Generates **action-ready** submission steps, anchor portfolios, and personalized outreach emails.
4. Tracks execution end-to-end. You approve, it never sends without you.

---

## Screenshots

> _Replace with real screenshots once captured._

| Dashboard | Opportunity Detail |
|-----------|--------------------|
| ![dashboard](docs/launch/screenshots/dashboard.png) | ![detail](docs/launch/screenshots/detail.png) |

| Action Plan | Execution Tracker |
|-------------|-------------------|
| ![action-plan](docs/launch/screenshots/action-plan.png) | ![tracker](docs/launch/screenshots/tracker.png) |

---

## Features

- **Real SERP discovery** — SerpAPI integration for top-10 results per keyword. Falls back to seed-list discovery when no key is set.
- **Multi-provider AI** — OpenAI, Anthropic, Gemini. Per-project user-supplied keys, encrypted at rest.
- **5 specialized agents** — Research, Classification, Content, Strategy, Action, Competitor. Each isolated and reusable.
- **Smart anchor portfolios** — distribution-aware (branded / generic / long-tail / partial / naked URL) to avoid over-optimization.
- **Context-aware outreach** — emails grounded in actual scraped recipient context, not templates.
- **Action plans** — every opportunity gets step-by-step submission instructions with prefilled content.
- **Quality gates** — automatic filtering by domain authority, spam risk, and relevance thresholds.
- **Production guardrails** — JWT auth, multi-tenant isolation, per-user rate limits, usage tracking, plan caps.
- **Async pipeline** — BullMQ workers handle scraping, classification, and content jobs with retries and rate limits.
- **Human-in-the-loop** — all outreach lands as `pending_review`. The system never submits to third parties.

---

## Tech Stack

| Layer | Tech |
|-------|------|
| API | Node.js 18 · Express |
| Database | MongoDB · Mongoose |
| Queue | Redis · BullMQ |
| Scraping | Playwright (Chromium, headless) |
| AI | OpenAI · Anthropic · Google Gemini |
| Auth | JWT · bcrypt |
| Frontend | React 18 · Vite · Tailwind · React Router · Axios |
| Observability | Pino · ExecutionLog audit trail |

---

## Quick Start

### Prerequisites

- Node.js ≥ 18.17
- MongoDB 6+ (local or hosted)
- Redis 6+ (local or hosted)

### 1. Backend

```bash
git clone https://github.com/<you>/seo-ai
cd seo-ai
npm install
npx playwright install chromium
cp .env.example .env

# Generate the secrets
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # ENCRYPTION_KEY
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"  # JWT_SECRET
```

Edit `.env`. At minimum set: `MONGO_URI`, `REDIS_HOST`, `ENCRYPTION_KEY`, `JWT_SECRET`. Add at least one of `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `GEMINI_API_KEY` (or supply per-project keys via the API).

Run two processes:

```bash
npm run dev          # API on :4000
npm run dev:workers  # Discovery / scrape / classify / content workers
```

(Optional) seed a demo user + project:

```bash
npm run seed
# -> demo@seo-ai.local / demo-password-123 + a sample project + a JWT for testing
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev   # :5173, proxies /api to :4000
```

Visit http://localhost:5173.

### 3. One-command alternative (Docker)

```bash
docker compose up --build
```

Brings up Mongo, Redis, the API, and the workers. The frontend still runs locally
(it doesn't need a container for dev).

### 4. Operational endpoints

- **Bull Board** — http://localhost:4000/admin/queues?token=$BULL_BOARD_TOKEN — live queue inspection (jobs, retries, failures).
- **Swagger UI** — http://localhost:4000/api/docs — interactive OpenAPI explorer.
- **Raw spec** — http://localhost:4000/api/openapi.json (or `.yaml`).

---

## API Overview

All `/api/projects/*` endpoints require `Authorization: Bearer <jwt>`.

### Auth

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/auth/signup` | Create account, returns JWT |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Current user + usage |

### Billing (Stripe)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/billing/status` | Plan, limits, usage |
| POST | `/api/billing/checkout` | Create Stripe Checkout session for `pro` or `team` |
| POST | `/api/billing/portal` | Open Stripe Customer Portal |
| POST | `/api/billing/webhook` | Stripe → us (verified raw body) |

### Projects

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/projects` | Create project |
| GET | `/api/projects` | List own projects |
| GET | `/api/projects/:id` | Get project |
| PATCH | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Archive project |
| POST | `/api/projects/:id/analyze` | Run discovery pipeline |
| GET | `/api/projects/:id/strategy` | 30-day strategy report |
| GET | `/api/projects/:id/competitors` | SERP-derived competitor footprint |

### Opportunities & content

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/projects/:id/opportunities` | Ranked list w/ filters |
| GET | `/api/projects/:id/opportunities/:oid` | Detail + generated content |
| PATCH | `/api/projects/:id/opportunities/:oid` | Update status |
| POST | `/api/projects/:id/opportunities/:oid/complete` | Mark completed |
| POST | `/api/projects/:id/generate-content` | Generate outreach / anchors / action plan / description |
| GET | `/api/projects/:id/outreach` | List drafted outreach |
| PATCH | `/api/projects/:id/outreach/:outreachId` | Approve / reject outreach |

### Sample flow

```bash
# 1) Sign up
curl -s -X POST http://localhost:4000/api/auth/signup \
  -H 'Content-Type: application/json' \
  -d '{"email":"alice@acme.com","password":"super-secret-pw","name":"Alice"}'
# Save the returned token as TOKEN

# 2) Create a project
curl -s -X POST http://localhost:4000/api/projects \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"Acme","url":"https://acme.com","keywords":["ai writing","content automation"],"industry":"saas"}'

# 3) Run analysis
curl -s -X POST http://localhost:4000/api/projects/<PID>/analyze -H "Authorization: Bearer $TOKEN"

# 4) Inspect ranked opportunities
curl -s "http://localhost:4000/api/projects/<PID>/opportunities?limit=20" -H "Authorization: Bearer $TOKEN"

# 5) Generate an action plan
curl -s -X POST http://localhost:4000/api/projects/<PID>/generate-content \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"opportunityId":"<OID>","kind":"action_plan"}'

# 6) Mark completed once executed
curl -s -X POST http://localhost:4000/api/projects/<PID>/opportunities/<OID>/complete \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"completedBy":"alice@acme.com","notes":"Submitted to G2"}'
```

---

## Architecture

```
┌──────────────┐    REST + JWT   ┌────────────────────┐
│  React app   │ ───────────────►│  Express API       │
│  (Vite)      │                 │  + auth + tenancy  │
└──────────────┘                 └────────┬───────────┘
                                          │
                ┌─────────────────────────┼─────────────────────────┐
                ▼                         ▼                         ▼
         ┌──────────────┐         ┌────────────────┐        ┌────────────────┐
         │  MongoDB     │         │  BullMQ Queues │        │  AI Provider   │
         │  Mongoose    │         │  (Redis)       │        │  Router        │
         └──────────────┘         └───────┬────────┘        │ OpenAI/Claude/ │
                                          │                 │ Gemini         │
                              ┌───────────┼───────────┐     └────────────────┘
                              ▼           ▼           ▼
                       ┌──────────┐ ┌──────────┐ ┌──────────┐
                       │Discovery │ │  Scrape  │ │ Classify │
                       │ Worker   │ │ (Playwr.)│ │ Worker   │
                       └──────────┘ └──────────┘ └──────────┘
                                          │
                                   ┌──────┴──────┐
                                   │   Content   │
                                   │   Worker    │
                                   └─────────────┘
```

**Layered scoring**

1. **Heuristic baseline** (deterministic by domain) — always works.
2. **SERP signal boost** — domains ranking for your keywords get DA + relevance lift.
3. **AI classification** — refined scores + spam-risk gate.
4. **Composite priority** — weighted blend, biased toward relevance and DA, penalized by spam.

---

## Safety Rules

Hard-coded in the platform:

- `ALLOW_SUBMISSIONS=false` and `DRY_RUN=true` are defaults. Real submissions throw `SUBMISSIONS_DISABLED` until both flags are explicitly flipped.
- URLs matching login/captcha patterns are auto-rejected during scraping.
- Spam risk ≥ 70 → opportunity auto-rejected.
- Outreach lands as `pending_review`. Nothing leaves the system without explicit human approval.
- The Action agent is prompt-constrained against captcha bypass, login automation, or ToS violations.

---

## Configuration Reference

See [`.env.example`](./.env.example) for all variables. Key knobs:

| Variable | Default | Effect |
|----------|---------|--------|
| `SERPAPI_KEY` | _empty_ | Enables real SERP discovery; fallback otherwise |
| `MIN_DOMAIN_AUTHORITY` | 20 | Default DA filter |
| `MAX_SPAM_RISK` | 70 | Default spam-risk filter |
| `MIN_RELEVANCE_SCORE` | 30 | Default relevance filter |
| `PLAN_MAX_PROJECTS` | 5 | Free-plan project cap |
| `PLAN_MAX_AI_CALLS_PER_MONTH` | 500 | Free-plan AI quota |
| `USER_RATE_LIMIT_PER_MIN` | 60 | Per-user request budget |
| `ALLOW_SUBMISSIONS` | false | Hard guard; never `true` in MVP |

---

## Project Layout

```
seo-ai/
├── src/
│   ├── config/         env, db, redis
│   ├── models/         User, Project, Opportunity, Outreach, ExecutionLog, Usage
│   ├── services/
│   │   ├── ai/         provider router + prompt library
│   │   ├── agents/     Research, Classification, Content, Strategy, Action, Competitor
│   │   ├── scraping/   Playwright wrapper + scrapers
│   │   ├── scoring/    layered scorer + filters
│   │   └── serp/       SerpAPI client
│   ├── queue/          BullMQ queues + 4 workers
│   ├── controllers/    auth, project, opportunity, content
│   ├── routes/         REST routers
│   ├── middleware/     auth, ownership, rate-limit, errors, validation
│   ├── utils/          logger, jwt, crypto, safety, asyncHandler
│   └── app.js
├── frontend/           React + Vite dashboard
├── seed/               directories + sample seeder
├── docs/launch/        landing page, demo, outreach copy
├── server.js           API entry
├── workers.js          Worker entry
└── package.json
```

---

## Stripe setup

1. Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in `.env`.
2. Create two recurring products in the Stripe dashboard. Copy their price IDs into `STRIPE_PRICE_PRO` and `STRIPE_PRICE_TEAM`.
3. Configure the webhook endpoint to `POST <your-domain>/api/billing/webhook` and forward these events:
   `checkout.session.completed`, `customer.subscription.{created,updated,deleted}`, `invoice.payment_failed`.
4. For local dev: `stripe listen --forward-to localhost:4000/api/billing/webhook`.

When Stripe isn't configured, the billing endpoints return `503 STRIPE_DISABLED` cleanly — the rest of the app works.

## Roadmap

- Real backlink-data integration (Moz / Ahrefs / Majestic)
- Team workspaces (multi-seat per tenant)
- Browser-extension companion for "submit and forward" flows
- Webhook events on opportunity completion (outbound webhooks for customers)
- E2E test suite (Playwright against the running app)

---

## License

**AGPL-3.0** — see [`LICENSE`](LICENSE) for the full text.

In short: you can use, modify, and self-host SEO-AI freely. If you offer SEO-AI (or
substantial portions of it) as a network service to other people, you must publish
your modified source under the AGPL too. If you need a commercial license that lets
you keep modifications proprietary, [open an issue](https://github.com/Nitinkaroshi/seo-ai/issues)
to discuss.

## Contributing

Issues + PRs welcome. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a PR —
it explains the dev setup, what makes a good PR, and the inbound contributor terms
(short version: opening a PR licenses your contribution under AGPL and grants the
project the right to relicense it under future commercial terms).
