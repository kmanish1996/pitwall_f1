// /api/news: the F1 News feed for the app.
//   GET /api/news                      latest 300 stories, then older big ones
//   GET /api/news?team=ferrari         one team's stories      &driver=hamilton  &topic=rumour  &top=1 (3+ outlets)
//   GET /api/news?limit=20&before=ISO  paging
//   GET /api/news?health=1             each outlet's last read: ok, last success, last error (not cached)
// Answers come from the "feed" document that news-ingest writes, and Netlify's CDN keeps each answer for a minute,
// so a busy page costs one function call a minute, not one per visitor.
import { getStore } from "@netlify/blobs";

const json = (o, cache) => new Response(JSON.stringify(o), { headers: { "content-type": "application/json; charset=utf-8",
  "access-control-allow-origin": "*", "cache-control": cache ? "public, max-age=30" : "no-store",
  ...(cache ? { "netlify-cdn-cache-control": "public, durable, s-maxage=60, stale-while-revalidate=600" } : {}) } });

export default async (req) => {
  const q = new URL(req.url).searchParams;
  const store = getStore({ name: "news", consistency: "strong" });
  if (q.get("health")) {
    const st = (await store.get("state", { type: "json" })) || { src: {} };
    return json({ lastRun: st.lastRun ? new Date(st.lastRun).toISOString() : null, queue: (st.queue || []).length, usage: st.usage,
                  sources: Object.fromEntries(Object.entries(st.src || {}).map(([k, h]) => [k, { ok: h.ok, url: h.url, lastOk: h.lastOk ? new Date(h.lastOk).toISOString() : null,
                    fails: h.fails, lastError: h.lastError, lastCount: h.lastCount }])) }, false);
  }
  const feed = (await store.get("feed", { type: "json" })) || { updated: null, sources: [], stories: [] };
  let list = feed.stories;
  const team = q.get("team"), driver = q.get("driver"), topic = q.get("topic"), before = Date.parse(q.get("before") || "");
  if (team) list = list.filter((s) => s.teams.includes(team));
  if (driver) list = list.filter((s) => s.drivers.includes(driver));
  if (topic) list = list.filter((s) => s.topic === topic);
  if (q.get("top")) list = list.filter((s) => s.major || s.src.length >= 3);
  if (Number.isFinite(before)) list = list.filter((s) => Date.parse(s.t) < before);
  const limit = Math.max(1, Math.min(600, +q.get("limit") || 600)), page = list.slice(0, limit);
  return json({ updated: feed.updated, summaries: feed.summaries, sources: feed.sources, stories: page,
                next: list.length > limit ? page[page.length - 1].t : null }, true);
};

export const config = { path: "/api/news" };
