# SEO-AI Frontend

Minimal React + Vite + Tailwind dashboard for the SEO-AI backend.

## Run

```bash
cd frontend
npm install
npm run dev
```

The dev server proxies `/api` to `http://localhost:4000`, so start the backend first
(`npm run dev` and `npm run dev:workers` in the project root).

## Pages

- `/projects` — project list
- `/projects/new` — create a project
- `/projects/:id` — dashboard with ranked opportunities + filters + "Run analysis"
- `/projects/:id/opportunities/:oid` — detail view with action plan, generated content, completion
- `/projects/:id/tracker` — table view filtered by status, mark complete in bulk
- `/login` — JWT login (works after Phase 5; pre-Phase-5 the backend has no `/auth` so visiting will 404 the API call — go straight to `/projects`).

## Build

```bash
npm run build
npm run preview
```
