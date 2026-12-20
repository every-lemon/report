# Research

A research library of short, sourced briefs on the technology that keeps the internet safe — how it works, where it breaks, and how to get it right.

Live at [research.freecode.page](https://research.freecode.page/).

- **17 briefs** across two series: Internet safety (13) and Hardware (4), with 169 primary sources.
- **Static pages** served by a Cloudflare Worker, with a small JSON API backed by D1 (SQLite) for newsletter signups and suggested topics.
- **No build step.** HTML, CSS and vanilla JavaScript only; fonts are self-hosted.
- Light and dark themes, a client-side search over every brief, and an "On this page" rail on wide screens.
- No PDFs: every brief is a web page.

## Project layout

```
public/
  index.html                 Landing page: hero search, latest brief, six newest briefs
  briefs/index.html          Full catalogue with series filters and a filter box
  briefs/<slug>/index.html   One folder per brief (17)
  search/index.html          Ranked client-side search with highlights and suggestions
  join/index.html            Topic requests and newsletter signup
  assets/
    site.css                 Styles for landing, catalogue, search and the join page
    brief.css                Shared stylesheet for every brief (screen + print)
    fonts.css + fonts/       Self-hosted Inter, Instrument Serif, JetBrains Mono
    theme.js                 Light/dark theme: system default, saved choice, toggle
    library-data.js          The catalogue: window.LIBRARY = { name, tagline, updated, briefs }
    library.js               Landing + catalogue rendering, filters, request/newsletter forms
    search.js                Search page: scoring, highlighting, ?q= sync
    brief.js                 Cover bit strip, progress bar, On this page rail, reveals
    research-logo.svg        Favicon (the Research mark)
src/worker.js                Worker: serves ./public and handles /api/*
wrangler.jsonc               Worker config: static assets (ASSETS) + D1 binding DB
tools/new-brief.mjs          Scaffolds a new brief from tools/templates/brief.html
docs/ADDING-A-BRIEF.md       How to write and wire in a new brief
AGENTS.md                    Notes for AI coding agents working in this repo
```

## Run locally

You need Node.js 18+ and a Cloudflare account for deploying.

```sh
npx wrangler dev
```

This serves the site at `http://localhost:8787` using a local D1 database created for the `DB` binding in `wrangler.jsonc`. Pages work without the API; the request and newsletter forms need it.

## API

| Method | Path | Body | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/subscribe` | `{ "email": "…" }` | Join the newsletter list (stored once per address) |
| `POST` | `/api/topics` | `{ "topic": "…" }` | Suggest a topic; exact duplicates are ignored |
| `GET` | `/api/topics` | — | The 8 most recent suggestions and the total count |
| `GET` | `/api/stats` | — | `{ subscribers, topics }` |

Both tables (`subscribers`, `topics`) are created on first use. No emails are sent — the list only stores addresses.

## Adding a brief

```sh
node tools/new-brief.mjs <slug> "<Title>" [--series "Internet safety"|Hardware] [--vol NN] [--date YYYY-MM]
```

The script creates `public/briefs/<slug>/index.html` and prints the catalogue entry to add at the top of `briefs` in `public/assets/library-data.js`. The full house style is in [docs/ADDING-A-BRIEF.md](docs/ADDING-A-BRIEF.md).

## Deploying

Create a D1 database and put its id in `wrangler.jsonc` (`d1_databases[0].database_id`), then deploy with `npx wrangler deploy`. Newsletter addresses and topic suggestions live in that database, not in this repository.

## Notes

- Research is an independent, unofficial project — not affiliated with any company or standards body.
- Briefs link to primary sources (standards, advisories, papers) written by their authors; check anything critical against the canonical source.
