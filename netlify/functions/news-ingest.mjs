// F1 News ingest: runs every 5 minutes. Reads every outlet in netlify/lib/news-sources.mjs, skips articles it has
// already seen, merges articles about the same event into one story, has Claude Haiku write the headline and the
// 60-word summary, stores the result in Netlify Blobs ("news" store) and pushes a notification for big stories.
// Settings (Netlify → Site configuration → Environment variables):
//   ANTHROPIC_API_KEY   required for summaries; without it cards show the outlet's own headline only
//   NEWS_DAILY_CAP      most Claude calls per day (default 600, about $0.10 a day on Haiku 5.5)
//   NEWS_PUSH           set to "off" to stop news notifications
import { getStore } from "@netlify/blobs";
import { runIngest, claudeClient } from "../lib/news-core.mjs";
import { SOURCES } from "../lib/news-sources.mjs";
import { getVapid, sendPush } from "../lib/webpush.mjs";

const SITE = "https://pitwallf1.in";

async function pushStory(story) {
  if (process.env.NEWS_PUSH === "off") return;
  const alerts = getStore({ name: "alerts", consistency: "strong" });
  const keys = await getVapid(alerts);
  const { blobs } = await alerts.list({ prefix: "sub/" });
  const outlets = story.sources.map((s) => s.name);
  const data = { title: "📰 " + story.headline, url: `${SITE}/news?s=${story.id}`, tag: "news-" + story.id,
                 body: (story.summary ? story.summary.split(/(?<=[.!?])\s/)[0] + " " : "") + `Reported by ${outlets.slice(0, 3).join(", ")}${outlets.length > 3 ? " and more" : ""}.` };
  let sent = 0, gone = 0;
  for (let i = 0; i < blobs.length; i += 25) {
    await Promise.all(blobs.slice(i, i + 25).map(async ({ key }) => {
      const rec = await alerts.get(key, { type: "json" });
      if (!rec || !rec.prefs || !rec.prefs.news) return;
      try {
        const st = await sendPush(rec.s, data, keys, { topic: data.tag.slice(0, 32), ttl: 3 * 3600, urgency: "normal" });
        if (st === 404 || st === 410) { await alerts.delete(key); gone++; } else if (st < 300) sent++;
      } catch {}
    }));
  }
  console.log(`news push ${story.id}: sent ${sent}, removed ${gone}`);
}

export default async () => {
  const blobs = getStore({ name: "news", consistency: "strong" });
  const store = { get: (k) => blobs.get(k, { type: "json" }), set: (k, v) => blobs.setJSON(k, v) };
  const card = claudeClient({ apiKey: process.env.ANTHROPIC_API_KEY });
  const report = await runIngest({ store, fetchFn: fetch, card, send: pushStory, sources: SOURCES,
                                   dailyCap: +process.env.NEWS_DAILY_CAP || 600 });
  const line = `news: ${report.fresh} new, ${report.created} stories, ${report.merged} merged, ${report.claude} summaries, queue ${report.queue}, ${report.ms} ms` +
               (report.pushes.length ? `, pushed ${report.pushes.join(",")}` : "") + (report.errors.length ? ` | errors: ${report.errors.slice(0, 3).join(" ; ")}` : "");
  console.log(line, JSON.stringify(report.sources));
  return new Response(line);
};

export const config = { schedule: "*/5 * * * *" };
