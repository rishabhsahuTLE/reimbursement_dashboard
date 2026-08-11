# Reimbursement Analytics — TeamLease Edtech

A dashboard over employee reimbursement claims (Zing) and travel bookings
(Quest2Travel): department/BU spend, top spenders, high-volume claim types,
expense trends, and travel analytics. Fully static — React reads pre-generated
JSON, no backend, no database.

## Setup

```bash
npm install
```

The dashboard ships with `src/data/*.json` already generated and committed, so
`npm run dev` works immediately without the source spreadsheet.

### Regenerating data (only needed if the source spreadsheet changes)

Place the source file at `source-data/Employee Dashboard .xlsx` (gitignored —
it contains employee PII and must never be committed), then:

```bash
npm run data:refresh
```

This overwrites `src/data/*.json` and `src/data/_dataQuality.json` (the latter
logs any rows that failed to parse — check it after every refresh).

## Development

```bash
npm run dev       # dev server with HMR
npm run build     # type-check + production build to dist/
npm run preview   # serve the production build locally
npm run smoke     # basic smoke test — see below
```

## Smoke testing

`npm run smoke` runs `scripts/smoke-test.sh`: builds the app, checks the built
bundle contains expected content, starts the preview server, and confirms it
responds. This is intentionally shallow — it answers "did it build" and "is
it serving," not a substitute for looking at the app. A Claude Code sub-agent,
`.claude/agents/repo-guardian.md`, runs this automatically after code changes
and also keeps `CLAUDE.md` in sync and checks git/deploy hygiene (no secrets,
no PII, `.gitignore` intact). Invoke it directly with something like "run the
repo guardian" or "check deploy readiness."

## Deploying

1. Push this repo to GitHub (the xlsx in `source-data/` stays out of it —
   `.gitignore` already excludes it, and `src/data/*.json` is committed so
   the deployed build doesn't need the spreadsheet at all).
2. In Vercel, import the GitHub repo as a new project. `vercel.json` already
   pins the build (`npm run build`) and output directory (`dist`), so the
   default Vite auto-detection isn't even required.
3. Deploy. No environment variables are needed.

To publish a data refresh: regenerate locally (`npm run data:refresh`), review
`git diff` on `src/data/`, commit, and push — Vercel redeploys on push.

## Project structure

See `CLAUDE.md` for the full data pipeline, widget-to-JSON mapping, and design
conventions — kept up to date by the `repo-guardian` agent.
