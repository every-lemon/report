# Project notes

freecode reads this file before every change. Add anything it should always remember about this project.

- The project is **Research** (research.freecode.page), a research library of sourced `briefs` on internet-safety technology and hardware. It was previously called “The Stacks” — do not reintroduce that name anywhere in the site. No third-party “prepared with …” credit appears anywhere — keep it that way.
- Users are beginner and intermediate programmers. The look is clean and Apple-like: white, system sans, blue `#0071e3` accent, pill buttons, rounded cards, restrained motion, no emoji, no gradient text, no dark-neon styling.
- There are **no PDFs**: no PDF buttons, links, or `report.pdf` files. Every brief is a web page.
- Every brief and the home page carry two footer notes verbatim: “Unofficial — an independent project, not affiliated with any company or standards body.” and “Made with freecode”.
- Layout:
  - `public/index.html` — the landing page. Static shell with inline CSS; the hero stats, latest-brief tile, series chips, search and brief cards are rendered from `public/assets/library-data.js` (`window.LIBRARY = {name, tagline, updated, briefs:[…]}`, newest brief first). Add a brief there, not in the HTML.
  - `public/assets/library.js` — catalogue rendering, search, filters, live stats, and the topic-suggestion + newsletter forms. `public/assets/brief.js` — cover bit strip (from `data-hex`), reading progress, scroll reveals.
  - `public/briefs/<slug>/index.html` — one folder per brief. Briefs link `../../assets/fonts.css`, `../../assets/brief.css` and end with `<script src="../../assets/brief.js"></script>`.
  - `public/assets/brief.css` — shared stylesheet for every brief (screen + print rules). Exposed as library.css in earlier notes — the file really is `brief.css`.
  - `public/assets/fonts/` + `fonts.css` — self-hosted fonts (URLs inside `fonts.css` are `fonts/<file>.woff2`).
- Adding a brief: `node tools/new-brief.mjs <slug> "<Title>" [--series …] [--vol NN] [--date YYYY-MM]` scaffolds `public/briefs/<slug>/index.html` from `tools/templates/brief.html` (cover motif = SHA-256 of the lowercase title) and prints the catalogue entry to paste at the top of `briefs` in `library-data.js`. Full guide: `docs/ADDING-A-BRIEF.md`.
- Backend: `src/worker.js` serves the static assets and handles `POST /api/subscribe {email}`, `POST /api/topics {topic, email?}`, `GET /api/topics` and `GET /api/stats`. Data lives in D1 (binding `DB`); tables are created on first use. No emails are sent — the subscriber list is only stored.
- Motion: scroll reveals use `IntersectionObserver`; content must stay visible without JavaScript (`html.js` gates the hidden initial state) and reduced-motion users get no animation.
- Print gotchas: screen-only badges and responsive rules must stay behind `@media screen and (max-width: …)`. Never put `margin` on `@page`.
- `wrangler.jsonc` serves `./public` as static assets with `run_worker_first` for `/api/*`. Preview links only work for the signed-in owner; use Publish to share.
