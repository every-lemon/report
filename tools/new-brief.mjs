// Scaffold a new brief in the library.
//
//   node tools/new-brief.mjs <slug> "<Title>" [--series "Internet safety"] [--vol 02] [--date 2026-12]
//
// Creates public/briefs/<slug>/index.html from tools/templates/brief.html,
// fills in the cover and page metadata, draws the cover motif from a real
// SHA-256 digest, and prints the catalogue entry to add to
// public/assets/library-data.js. Run from the project root.
import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";

const args = process.argv.slice(2);
const flags = {};
const rest = [];
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith("--")) { flags[args[i].slice(2)] = args[i + 1]; i++; }
  else rest.push(args[i]);
}
let [slug, rawTitle] = rest;

const fail = (msg) => { console.error(msg); process.exit(1); };
if (!slug || !rawTitle) fail('Usage: node tools/new-brief.mjs <slug> "<Title>" [--series "..."] [--vol 02] [--date 2026-12]');
if (!/^[a-z0-9-]+$/.test(slug)) fail("Slug must be lowercase letters, digits and hyphens (e.g. dmarc-email-authentication).");

const title = rawTitle.trim().replace(/[.\u2026]+$/, "");
const root = path.resolve(".");
const dir = path.join(root, "public", "briefs", slug);
try { await access(dir); fail(`public/briefs/${slug}/ already exists — pick another slug or edit it directly.`); } catch {}

const dataPath = path.join(root, "public", "assets", "library-data.js");
let dataSrc = "";
try { dataSrc = await readFile(dataPath, "utf8"); } catch { fail("Missing public/assets/library-data.js"); }

// next volume number = highest existing + 1 (unless --vol is given)
let vol = flags.vol;
if (!vol) {
  const vols = [...dataSrc.matchAll(/vol:\s*"(\d+)"/g)].map((m) => parseInt(m[1], 10));
  vol = String((vols.length ? Math.max(...vols) : 0) + 1).padStart(2, "0");
}
const series = (flags.series || "Internet safety").trim();
const now = new Date();
const date = flags.date || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
const [y, m] = date.split("-").map(Number);
const dateLabel = new Date(y, (m || 1) - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" });

// Cover motif: the first 128 bits of SHA-256 of the title, drawn as a bit strip.
const motif = createHash("sha256").update(title.toLowerCase()).digest("hex");

let tpl = await readFile(path.join(root, "tools", "templates", "brief.html"), "utf8");
const fill = {
  "{{TITLE}}": title,
  "{{VOL}}": vol,
  "{{SERIES}}": series,
  "{{DATE}}": dateLabel,
  "{{MOTIF}}": motif,
};
for (const [k, v] of Object.entries(fill)) tpl = tpl.split(k).join(v);
if (/\{\{[A-Z_]+\}\}/.test(tpl)) fail("Template still has unfilled placeholders: " + tpl.match(/\{\{[A-Z_]+\}\}/)[0]);

await mkdir(dir, { recursive: true });
await writeFile(path.join(dir, "index.html"), tpl, "utf8");

const entry = `    {
      id: "${slug}",
      vol: "${vol}",
      series: "${series}",
      title: "${title}.",
      subtitle: "REPLACE: one-sentence subtitle shown on the catalogue card.",
      summary: "REPLACE: two-sentence summary of what the brief covers and finds.",
      date: "${date}",
      dateLabel: "${dateLabel}",
      sections: 4,
      sources: 0,
      tags: ["REPLACE"],
      href: "briefs/${slug}/",
      motif: "${motif}"
    }`;

console.log(`\nCreated public/briefs/${slug}/index.html  (Vol. ${vol} · ${series} · ${dateLabel})`);
console.log("\nNext steps");
console.log("  1. Write the research in that index.html (replace the placeholder chapters; the CSS classes are listed at the top of the file).");
console.log("  2. Paste this entry at the TOP of the briefs array in public/assets/library-data.js and replace the REPLACE fields,\n     plus sections/sources once the brief is finished:\n");
console.log(entry);
console.log("\n  3. Update sections/sources counts in the catalogue entry to match the finished brief.");
console.log("  4. Preview the site and publish when it reads well.\n");
