# Adding a brief to Research

Research is a static site in `public/` served by a small Worker (`src/worker.js`).

```
public/
  index.html                 the landing page (hero, latest brief, catalogue, topics, newsletter)
  assets/
    brief.css                shared styles for every brief (screen + print rules)
    brief.js                 shared behaviour: cover bit strip, reading progress, scroll reveals
    library.js               catalogue rendering, search, filters, newsletter + topic forms
    library-data.js          THE CATALOGUE — one object per brief
    fonts.css, fonts/        self-hosted fonts
  briefs/
    <slug>/index.html        one folder per brief
src/
  worker.js                  /api/subscribe, /api/topics, /api/stats backed by D1
tools/
  new-brief.mjs              scaffold a new brief folder + print its catalogue entry
  templates/brief.html       the skeleton a new brief starts from
```

## 1 · Scaffold

```bash
node tools/new-brief.mjs dmarc-email-authentication "Proof of sender"
```

Optional flags: `--series "Internet safety"` (default; use `Hardware` for hardware), `--vol 08` (default: next number), `--date 2026-12`.

This creates `public/briefs/<slug>/index.html` from the template, fills the cover (title, volume, series, date), draws the cover bit strip from SHA-256 of the slug, and prints a ready catalogue entry.

## 2 · Write the research

Open `public/briefs/<slug>/index.html`. The comment at the top lists the building blocks the stylesheet provides. For a full worked example, copy the structure of `public/briefs/passkeys/index.html`.

House style:

- Chapters are `<section class="chapter">`; each opens with a `.ch-head` badge and a headline `<h2>` that states the finding, not the topic.
- Checkable claims carry a citation `<a class="cite" href="#ref-1">[1]</a>` pointing at the numbered Sources list.
- End with a numbered sources list. Prefer primary documents (standards, advisories, papers).
- Every brief page needs `<script src="../../assets/brief.js"></script>` at the end.
- The footer carries two notes: “Unofficial — an independent project…” and “Made with freecode”. Keep them.

## 3 · Register it in the catalogue

Paste the entry printed by the scaffold at the top of the `briefs` array in `public/assets/library-data.js` (newest first) and replace the `REPLACE` fields. Set `sections` and `sources` to the real counts.

The landing page, its search, series chips, counts and the latest-brief tile all read from this one file.

## 4 · Topics and newsletter (API)

`src/worker.js` stores newsletter subscribers and suggested topics in D1 (binding `DB`; tables are created automatically on first use).

- `POST /api/subscribe` `{ email }`
- `POST /api/topics` `{ topic }`
- `GET /api/topics` — latest suggestions
- `GET /api/stats`

Sending actual emails is not implemented — the subscriber list is stored for export to an email provider later.

## Notes for whoever edits next

- **Motion:** reveals come from `brief.js` / `library.js` using `IntersectionObserver`. Content is visible without JavaScript; `html.js` gates the hidden initial state. Reduced-motion users get no animation.
- **No PDFs:** the site offers no PDF edition. Print rules remain in `brief.css` in case one is ever wanted.
- **Brand:** the site is called **Research**. Do not reintroduce other names.
- Fonts: `fonts.css` is inside `assets/`, so its URLs are `fonts/<file>.woff2`. A brief two levels down links `../../assets/fonts.css` and `../../assets/brief.css`.
