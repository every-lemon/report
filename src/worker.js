// Research — Worker backend.
// Serves the static site from ./public and handles a small JSON API stored in D1:
//   POST /api/subscribe  { email }            join the newsletter list
//   POST /api/topics     { topic, email? }    suggest a topic to research
//   GET  /api/topics                          latest suggestions + counts
//   GET  /api/stats                           number of briefs, subscribers, topics
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS subscribers (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     email TEXT NOT NULL UNIQUE,
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   )`,
  `CREATE TABLE IF NOT EXISTS topics (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     topic TEXT NOT NULL,
     email TEXT,
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   )`,
];

let ready = null;
async function db(env) {
  if (!env.DB) throw new Error("Database binding DB is not configured");
  if (!ready) {
    ready = env.DB
      .batch(SCHEMA.map((s) => env.DB.prepare(s)))
      // One-time tidy-up: drop the smoke-test suggestion created when the API was first checked.
      .then(() => env.DB.prepare("DELETE FROM topics WHERE topic = ?").bind("zz test topic check").run())
      .catch((e) => {
        ready = null;
        throw e;
      });
  }
  await ready;
  return env.DB;
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const cleanEmail = (v) => {
  const s = String(v || "").trim().toLowerCase();
  return /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length <= 254 ? s : "";
};
const cleanTopic = (v) => String(v || "").replace(/\s+/g, " ").trim().slice(0, 160);

async function readJson(req) {
  const ct = req.headers.get("content-type") || "";
  if (!ct.includes("application/json")) return null;
  try {
    const body = await req.json();
    return body && typeof body === "object" ? body : null;
  } catch {
    return null;
  }
}

async function api(req, env, url) {
  try {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { allow: "GET,POST,OPTIONS" } });
    const path = url.pathname;

    if (path === "/api/stats" && req.method === "GET") {
      const d = await db(env);
      const [s, t] = await Promise.all([
        d.prepare("SELECT COUNT(*) AS n FROM subscribers").first(),
        d.prepare("SELECT COUNT(*) AS n FROM topics").first(),
      ]);
      return json({ subscribers: s.n, topics: t.n });
    }

    if (path === "/api/topics" && req.method === "GET") {
      const d = await db(env);
      const { results } = await d
        .prepare("SELECT topic, created_at FROM topics ORDER BY id DESC LIMIT 8")
        .all();
      const count = await d.prepare("SELECT COUNT(*) AS n FROM topics").first();
      return json({ topics: results || [], count: count.n });
    }

    if (path === "/api/topics" && req.method === "POST") {
      const body = await readJson(req);
      if (!body) return json({ ok: false, error: "Send a JSON body." }, 400);
      const topic = cleanTopic(body.topic);
      if (topic.length < 3) return json({ ok: false, error: "Please describe the topic in a few words." }, 400);
      const email = body.email ? cleanEmail(body.email) : "";
      const d = await db(env);
      // Avoid exact duplicate suggestions stacking up.
      const dup = await d.prepare("SELECT id FROM topics WHERE lower(topic) = lower(?)").bind(topic).first();
      if (!dup) await d.prepare("INSERT INTO topics (topic, email) VALUES (?, ?)").bind(topic, email || null).run();
      const { results } = await d.prepare("SELECT topic, created_at FROM topics ORDER BY id DESC LIMIT 8").all();
      const count = await d.prepare("SELECT COUNT(*) AS n FROM topics").first();
      return json({ ok: true, duplicate: !!dup, topics: results || [], count: count.n });
    }

    if (path === "/api/subscribe" && req.method === "POST") {
      const body = await readJson(req);
      if (!body) return json({ ok: false, error: "Send a JSON body." }, 400);
      const email = cleanEmail(body.email);
      if (!email) return json({ ok: false, error: "That email address doesn’t look right." }, 400);
      const d = await db(env);
      await d.prepare("INSERT OR IGNORE INTO subscribers (email) VALUES (?)").bind(email).run();
      return json({ ok: true });
    }

    return json({ ok: false, error: "Not found" }, 404);
  } catch (err) {
    return json({ ok: false, error: "Something went wrong on our side. Please try again." }, 500);
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) return api(req, env, url);
    if (env.ASSETS) return env.ASSETS.fetch(req);
    return new Response("Not found", { status: 404 });
  },
};
