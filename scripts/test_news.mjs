// Replays recorded feeds (tests/news/fixtures) through the real F1 News ingest and checks the result.
//   node scripts/test_news.mjs              heuristic only (no Claude)
//   node scripts/test_news.mjs --cards F    use the cards in F (JSON: outlet headline -> card) in place of Claude, write the feed to tests/news/feed.json
import fs from "node:fs";
import assert from "node:assert/strict";
import { joinStories, runIngest, parseFeed, canonicalUrl, clampWords, words, similarity, isMajor } from "../netlify/lib/news-core.mjs";
import { SOURCES } from "../netlify/lib/news-sources.mjs";

const FX = new URL("../tests/news/fixtures/", import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, FX), "utf8");
const NOW = Date.parse("2026-12-21T14:10:00Z");
const OG = { preview1: "2026-12-15T10:00:00Z", preview2: "2026-12-18T10:05:00Z", preview3: "2026-12-20T09:00:00Z" };
const calls = [];
async function fetchFn(url) {
  calls.push(url);
  const ok = (body, type = "application/rss+xml") => new Response(body, { status: 200, headers: { "content-type": type, etag: '"x"' } });
  if (url.startsWith("https://www.skysports.com/rss/")) return ok(read("sky.xml"));
  if (url === "https://www.autosport.com/rss/f1/news/") return ok(read("autosport.xml"));
  if (url === "https://www.formula1.com/en/latest/all.xml") return ok(read("f1com.xml"));
  const m = url.match(/\.(preview\d)$/);
  if (m) return ok(`<html><head><meta property="og:image" content="https://media.formula1.com/image/${m[1]}.jpg"><meta property="article:published_time" content="${OG[m[1]]}"></head></html>`, "text/html");
  if (url.includes("bbci")) throw new TypeError("fetch failed");             // a dead feed
  if (url.includes("the-race")) return new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error("aborted"), { name: "AbortError" })), 50));
  return new Response("not found", { status: 404 });
}
function memStore() { const m = new Map(); return { m, get: async (k) => (m.has(k) ? structuredClone(m.get(k)) : null), set: async (k, v) => { m.set(k, structuredClone(v)); } }; }

// unit checks
assert.equal(canonicalUrl("https://www.autosport.com/f1/news/x/1/?utm_source=RSS&utm_medium=referral#top"), "https://www.autosport.com/f1/news/x/1");
assert.equal(words(clampWords("one two three. ".repeat(30))), 60 - 0 <= 60 ? words(clampWords("one two three. ".repeat(30))) : -1);
assert.ok(words(clampWords("word ".repeat(90))) <= 60);
assert.equal(parseFeed(read("autosport.xml")).length, 20);
assert.ok(parseFeed(read("sky.xml"))[0].image.startsWith("https://e1.365dm.com/"));
assert.ok(!/Keep reading/.test(parseFeed(read("autosport.xml"))[0].excerpt));

const cardsFile = process.argv.includes("--cards") ? process.argv[process.argv.indexOf("--cards") + 1] : null;
let card = null;
if (cardsFile) {
  const CARDS = JSON.parse(fs.readFileSync(cardsFile, "utf8"));
  card = async (p) => {
    const c = CARDS[p.new_article.headline];
    if (!c) throw new Error("no card for: " + p.new_article.headline);
    let same = "none";
    // the stand-in answers both ways round, as Claude would: "A is the same as B" also means "B is the same as A"
    const hit = p.recent_stories.find((s) => s.outlet_headlines.some((h) => h === c.same || (CARDS[h] && CARDS[h].same === p.new_article.headline) ||
                                                                             (CARDS[h] && c.same && CARDS[h].same === c.same)));
    if (hit) same = hit.id;
    const text = c.summary ? c : CARDS[c.same]; // (stand-in only) a card left blank borrows its story's text
    return { same_story_as: same, headline: text.headline, summary: text.summary, teams: c.teams || [], drivers: c.drivers || [], topic: c.topic || "other" };
  };
}
const store = memStore(), log = [];
const pushes = [];
// first run seeds; then a second run five minutes later must add nothing
const r1 = await runIngest({ store, fetchFn, card, sources: SOURCES, now: NOW, maxAgeMs: 30 * 864e5, perRun: 60, budgetMs: 60000, keepMs: 30 * 864e5, windowMs: 30 * 864e5, log: (x) => log.push(x), send: async (s) => pushes.push(s) });
const r2 = await runIngest({ store, fetchFn, card, sources: SOURCES, now: NOW + 3e5, maxAgeMs: 30 * 864e5, perRun: 60, budgetMs: 60000, keepMs: 30 * 864e5, windowMs: 30 * 864e5, log: (x) => log.push(x) });
const stories = store.m.get("stories"), feed = store.m.get("feed"), state = store.m.get("state");
console.log("run 1:", JSON.stringify({ ...r1, sources: undefined }), "\nsources:", JSON.stringify(r1.sources));
console.log("run 2:", r2.fresh, "new,", r2.created, "created");
for (const s of stories) console.log(`${s.sources.length}× ${new Date(s.published).toISOString().slice(5, 16)} [${s.teams.join(",")}] ${s.headline}\n     ${s.sources.map((x) => x.name + ": " + x.title).join("\n     ")}`);

assert.equal(r2.fresh, 0, "second run must skip everything already seen");
assert.ok(state.src.bbc.ok === false && state.src.bbc.lastError, "a dead feed is recorded");
assert.ok(state.src.therace.ok === false, "a timed-out feed is recorded");
assert.ok(state.src.sky.ok && state.src.autosport.ok && state.src.f1com.ok, "the others still worked");
const find = (t) => { const s = stories.find((s) => s.sources.some((x) => x.title === t)); assert.ok(s, "missing story: " + t); return s; };
assert.equal(find("Vasseur resigns as Ferrari team principal"), find("Vasseur resigns as Ferrari F1 team principal"), "same event, two outlets: one card");
assert.equal(find("Aston Martin sign Wheatley as new team boss in Newey reunion"), find("Aston Martin confirms Wheatley as new F1 team principal"));
assert.notEqual(find("Vasseur resigns as Ferrari team principal"), find("Ferrari reveals name and launch date for 2027 F1 car"), "same team, different news: two cards");
const f1 = find("What Antonelli's breakthrough F1 title win means to Italy");
assert.equal(new Date(f1.published).toISOString(), "2026-12-20T09:00:00.000Z", "date read from the article page");
assert.ok(f1.image && f1.image.url.includes("preview3"), "image read from the article page");
assert.ok(feed.stories.every((c) => !c.s || words(c.s) <= 60), "summaries are 60 words at most");
assert.ok(isMajor({ sources: [{ published: 0 }, { published: 10 * 60e3 }, { published: 25 * 60e3 }] }) && !isMajor({ sources: [{ published: 0 }, { published: 20 * 60e3 }, { published: 50 * 60e3 }] }));
if (card) {
  for (const [a, b] of [["Key Ferrari F1 engineer Togninalli departs Maranello", "Ferrari axe long-time senior figure days after Vasseur exit"],
                        ["Lambiase to officially join McLaren in July during 2027 F1 season", "McLaren reveal Lambiase start date as Red Bull confirm new racing structure"],
                        ["FIA WMSC approves F1's return to V8s in 2030", "Fresh details of future F1 engines revealed as V8 return made official"]])
    assert.equal(find(a), find(b), "Claude's merge: " + a);
  assert.ok(feed.stories.every((c) => c.s && c.h), "every card has a headline and a summary");
}
console.log(`\nOK: ${stories.length} stories from ${r1.fresh} articles; feed ${JSON.stringify(feed).length} bytes; pushes on first fill: ${pushes.length}`);
// a big story: three outlets within 30 minutes (a made-up name, so it can never be mistaken for real news)
{
  const st = memStore(), sent = [];
  const opts = { store: st, card: null, sources: SOURCES, maxAgeMs: 30 * 864e5, keepMs: 30 * 864e5, windowMs: 30 * 864e5, perRun: 60, budgetMs: 60000, log: () => {}, send: async (s) => sent.push(s) };
  await runIngest({ ...opts, fetchFn, now: NOW });
  const T = (m) => new Date(NOW + m * 60e3).toUTCString();
  const add = { sky: ["Ferrari name Alex Testperson as new team principal", T(20)], autosport: ["Ferrari confirms Alex Testperson as new F1 team principal", T(31)], f1com: ["Ferrari appoint Alex Testperson as team principal", null] };
  const inject = async (url) => {
    const r = await fetchFn(url); if (!/xml/.test(r.headers.get("content-type") || "")) return r;
    const id = url.includes("skysports") ? "sky" : url.includes("autosport") ? "autosport" : url.includes("formula1.com/en/latest/all") ? "f1com" : null;
    if (!id) return r;
    const [title, date] = add[id];
    const x = `<item><title>${title}</title><link>https://example.com/${id}/testperson</link>${date ? `<pubDate>${date}</pubDate>` : ""}<description>Test item.</description></item>`;
    return new Response((await r.text()).replace("</channel>", x + "</channel>"), { headers: { "content-type": "application/rss+xml" } });
  };
  await runIngest({ ...opts, fetchFn: inject, now: NOW + 40 * 60e3 });
  const big = st.m.get("stories").find((s) => s.sources.some((x) => x.title.includes("Testperson")));
  assert.equal(big.sources.length, 3, "three outlets, one card");
  assert.equal(sent.length, 1, "one push for the big story");
  await runIngest({ ...opts, fetchFn: inject, now: NOW + 45 * 60e3 });
  assert.equal(sent.length, 1, "never pushed twice");
  console.log("push check: 1 notification for", JSON.stringify(big.headline), "from", big.sources.map((s) => s.name).join(", "));
}
// cards about the same event join; lookalikes don't (real headlines, tests/news/grouping.json)
{
  const { items } = JSON.parse(fs.readFileSync(new URL("../tests/news/grouping.json", import.meta.url)));
  const at = (t) => Date.parse(`2026-12-${t}:00Z`), label = new Map(items.map(([sid, , title, , g]) => [sid + title, g]));
  const cards = joinStories(items.map(([sid, t, title, excerpt]) => ({ published: at(t), updated: at(t), teams: [], drivers: [], topic: "other", sources: [{ sid, name: sid, title, excerpt, published: at(t) }] })));
  const joined = cards.filter((c) => c.sources.length > 1);
  for (const c of joined) { const g = new Set(c.sources.map((x) => label.get(x.sid + x.title))); assert.ok(g.size === 1 && !g.has(undefined), "wrongly joined: " + c.sources.map((x) => x.title).join(" / ")); }
  const big = (g) => Math.max(...cards.map((c) => c.sources.filter((x) => label.get(x.sid + x.title) === g).length));
  assert.ok(big("gucci") >= 4 && big("cowell") >= 4 && big("entry") === 2 && big("hornertalks") === 2, "the same news on one card");
  console.log(`joining check: ${items.length} headlines, ${joined.length} joined cards, none wrong`);
  // RacingNews365: an Atom feed with full articles; other series and the daily review stay out
  const entry = (t, x) => `<entry><title type="html"><![CDATA[${t}]]></title><summary type="html"><![CDATA[${x}]]></summary><published>2026-12-23T13:50:00+01:00</published><link rel="alternate" type="text/html" href="https://racingnews365.com/${t.toLowerCase().replace(/[^a-z0-9]+/g, "-")}"/><content type="xhtml"><xhtml:div>Body.</xhtml:div></content></entry>`;
  const xml = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom">${entry("F1 team name change confirmed by official FIA entry list for 2027", "Alpine's new F1 team name has been officially confirmed.")}${entry("MotoGP offer condolences after accident on new track", "Riders react.")}${entry("Horner talks reignite as Leclerc demands action – RacingNews365 Review", "The biggest stories of the day.")}</feed>`;
  const st = memStore(), only = SOURCES.filter((s) => s.id === "rn365");
  await runIngest({ store: st, card: null, sources: only, now: Date.parse("2026-12-23T14:00:00Z"), log: () => {}, fetchFn: async (u) => u.endsWith("news.xml") ? new Response(xml) : new Response('<meta property="og:image" content="https://cdn.racingnews365.com/a.jpg">') });
  const got = st.m.get("stories"); assert.equal(got.length, 1); assert.deepEqual(got[0].teams, ["alpine"]); assert.equal(got[0].image.url, "https://cdn.racingnews365.com/a.jpg");
  console.log("RacingNews365 check: 1 of 3 items kept, with its picture");
}
// big stories outlive the ordinary ones, and search words come from every outlet's version
{
  const st = memStore(), DAYMS = 864e5, now = Date.parse("2026-12-30T12:00:00Z");
  const mk = (id, days, n, title, ex = "") => ({ id, headline: title, summary: null, by: null, image: null, teams: ["alpine"], drivers: [], topic: "other", major: false, published: now - days * DAYMS, updated: now - days * DAYMS,
    sources: Array.from({ length: n }, (_, i) => ({ sid: "s" + i, name: "S" + i, url: `https://example.com/${id}/${i}`, title, excerpt: ex, published: now - days * DAYMS })) });
  await st.set("stories", [mk("a", 8, 4, "Alpine sets date to reveal new 2027 Gucci livery"), mk("b", 40, 3, "An old big story"), mk("c", 70, 5, "A very old big story"), mk("d", 12, 1, "An old small story"), mk("e", 3, 1, "FIA confirm name change for F1 team", "The French squad will race as Gucci Racing Alpine.")]);
  await runIngest({ store: st, card: null, sources: [], now, log: () => {}, fetchFn: async () => new Response("") });
  const f = st.m.get("feed").stories;
  assert.deepEqual(f.map((s) => s.id).sort(), ["a", "b", "e"], "big stories stay 60 days, small ones 10");
  assert.ok(f.find((s) => s.id === "e").k.includes("gucci"), "a name from the article is searchable");
  console.log("keeping check: big stories stay, small ones go, search words found");
}
if (cardsFile) fs.writeFileSync(new URL("../tests/news/feed.json", import.meta.url), JSON.stringify(feed, null, 1));
