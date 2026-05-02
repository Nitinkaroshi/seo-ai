# Contributing to SEO-AI

Thanks for considering a contribution. This is an open-source project under the AGPL-3.0,
maintained by Nitin Karoshi. We welcome bug reports, feature ideas, and pull requests.

---

## Quick links

- **Bug reports / feature requests** — [open an issue](https://github.com/Nitinkaroshi/seo-ai/issues/new)
- **Security issues** — please email the maintainer directly, do **not** open a public issue
- **Larger changes** — open an issue first to discuss the design before sending code

---

## Development setup

```bash
# Backend
npm install
npx playwright install chromium
cp .env.example .env
# Fill ENCRYPTION_KEY and JWT_SECRET (see README for generation snippet)

npm run dev          # API
npm run dev:workers  # workers
npm test             # full test suite

# Frontend
cd frontend && npm install && npm run dev
```

You can also run the whole stack with `docker compose up --build`.

---

## What makes a good PR

1. **One thing per PR.** Smaller, focused PRs get reviewed faster.
2. **Tests for new behavior.** If you touch a controller, add a test in `tests/integration/`. If you touch a pure function, add a unit test.
3. **No new dependencies without discussion** — open an issue first if your change adds a package.
4. **Lint clean.** Run `npm run lint` (and the test suite) before pushing.
5. **Conventional commit prefix.** `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`. Helps with changelogs later.
6. **Update the OpenAPI spec** (`docs/openapi.yaml`) if you change the API surface.

---

## Contributor agreement

By submitting a pull request to this repository, you agree to the following:

### 1. You have the right to contribute it.

If you wrote it, great. If your employer owns rights to your work product, you have your
employer's permission to contribute it. This is the standard
[Developer Certificate of Origin](https://developercertificate.org).

We **don't** require a DCO sign-off in commits — opening the PR is the certification.

### 2. You grant the project broad rights to your contribution.

You license your contribution to the project under the **AGPL-3.0**, the same license
this repository uses.

In addition, you grant the project maintainers a **perpetual, irrevocable, worldwide,
royalty-free license** to redistribute your contribution under future license terms —
including other open-source licenses or commercial licenses. This lets us add a paid
commercial license later (for users who can't comply with AGPL) without having to
chase down every past contributor for permission.

This is sometimes called an "inbound=outbound + relicensing grant." It is similar to
the contributor terms used by Cal.com, Mattermost, and Plausible.

If your contribution is **substantial** (>200 LOC) or you're contributing **on behalf
of a company**, please mention your affiliation in the PR description so we have a
clean trail of provenance.

If you can't agree to the relicensing grant — for example, your employer's policy
forbids it — let us know in the PR and we'll work out an alternative (or, in some
cases, decline to merge).

---

## Code style

- 2-space indentation.
- Single quotes for strings, except where escaping makes double quotes cleaner.
- `'use strict'` at the top of each backend file (we're CommonJS for now).
- Async/await over `.then()` chains.
- Don't add comments for what the code does — only for *why*, when it's non-obvious.
- Don't add error handling for impossible cases. Validate at boundaries (route handlers, external APIs); trust internal calls.

---

## Project structure cheat sheet

```
src/
  controllers/   thin HTTP handlers — validation + orchestration only
  services/      domain logic. Pure, testable.
    agents/      AI agents (Research, Classification, Content, Strategy, Action, Competitor)
    ai/          provider router (OpenAI / Anthropic / Gemini)
    scoring/     domain authority + spam + relevance scorer
    scraping/    Playwright wrapper
    serp/        SerpAPI client (with Redis cache)
    cache/       generic Redis cache helper
    billing/     Stripe service
  queue/         BullMQ workers (discovery → scrape → classify → content)
  models/        Mongoose schemas
  middleware/    auth, ownership, rate limit, errors, validation
```

Add new agents under `src/services/agents/`, register them in `src/services/agents/index.js`, add an eval case in `evals/cases/`.

---

## Reporting security issues

Please **don't** open public issues for security vulnerabilities. Email the
maintainer (see the GitHub profile) with the details. We'll acknowledge within
72 hours and coordinate a disclosure timeline.
