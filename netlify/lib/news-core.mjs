// F1 News: everything between "an outlet's feed" and "a card on /news", with no Netlify specifics, so it can be
// tested with recorded feeds (scripts/test_news.mjs). netlify/functions/news-ingest.mjs wires it to Netlify Blobs,
// fetch and the Claude API.
//
// Storage (one Netlify Blobs store called "news"; each key holds one JSON document):
//   state    { v, seeded, seen: {urlKey: firstSeenMs}, queue: [Item], src: {sourceId: SourceHealth},
//              usage: {day, calls}, pushes: [ms], runs }
//   stories  [Story]   the last 10 days, newest first, at most 700; stories three or more outlets covered stay 60 days
//   feed     { updated, sources: [{id, name, ok, lastOk}], stories: [Card] }   what /api/news serves
//
// Item   { key, sid, source, url, title, excerpt, image, published, firstSeen, cats, tries }
// Story  { id, headline, summary, by, input ("excerpt"|"title"), image: {url, credit, link} | null, teams, drivers,
//          topic, published, updated, sources: [{sid, name, url, title, excerpt, published}], major, pushedAt, redo }
// Card   { id, h, s, img: {u, c, l} | null, t, up, teams, drivers, topic, major, src: [{n, u}] }
import crypto from "node:crypto";

export const TEAMS = [
  { id: "mercedes", name: "Mercedes", color: "#00D7B6", words: ["mercedes", "wolff", "brackley"] },
  { id: "ferrari", name: "Ferrari", color: "#ED1131", words: ["ferrari", "maranello", "scuderia", "vasseur", "vigna"] },
  { id: "mclaren", name: "McLaren", color: "#F47600", words: ["mclaren", "stella", "zak brown", "woking"] },
  { id: "red-bull", name: "Red Bull", color: "#4781D7", words: ["red bull", "mekies", "milton keynes"] },
  { id: "aston-martin", name: "Aston Martin", color: "#229971", words: ["aston martin", "aston", "newey", "wheatley", "cowell", "silverstone factory"] },
  { id: "alpine", name: "Alpine", color: "#00A1E8", words: ["alpine", "enstone", "briatore"], also: ["gucci"] },
  { id: "williams", name: "Williams", color: "#1868DB", words: ["williams", "vowles"] },
  { id: "racing-bulls", name: "Racing Bulls", color: "#6C98FF", words: ["racing bulls", "vcarb", "faenza"] },
  { id: "haas", name: "Haas", color: "#9C9FA2", words: ["haas", "komatsu"] },
  { id: "audi", name: "Audi", color: "#C9CED3", words: ["audi", "sauber", "hinwil", "binotto"] },
  { id: "cadillac", name: "Cadillac", color: "#D4B26A", words: ["cadillac", "general motors", "lowdon"] },
];
export const DRIVERS = [
  ["antonelli", "Kimi Antonelli", "mercedes"], ["russell", "George Russell", "mercedes"],
  ["leclerc", "Charles Leclerc", "ferrari"], ["hamilton", "Lewis Hamilton", "ferrari"],
  ["norris", "Lando Norris", "mclaren"], ["piastri", "Oscar Piastri", "mclaren"],
  ["verstappen", "Max Verstappen", "red-bull"], ["hadjar", "Isack Hadjar", "red-bull"],
  ["alonso", "Fernando Alonso", "aston-martin"], ["stroll", "Lance Stroll", "aston-martin"],
  ["gasly", "Pierre Gasly", "alpine"], ["colapinto", "Franco Colapinto", "alpine"],
  ["albon", "Alex Albon", "williams"], ["sainz", "Carlos Sainz", "williams"],
  ["lawson", "Liam Lawson", "racing-bulls"], ["lindblad", "Arvid Lindblad", "racing-bulls"], ["tsunoda", "Yuki Tsunoda", "racing-bulls"],
  ["ocon", "Esteban Ocon", "haas"], ["bearman", "Ollie Bearman", "haas"],
  ["hulkenberg", "Nico Hulkenberg", "audi"], ["bortoleto", "Gabriel Bortoleto", "audi"],
  ["perez", "Sergio Perez", "cadillac"], ["bottas", "Valtteri Bottas", "cadillac"],
].map(([id, name, team]) => ({ id, name, team }));
export const TOPICS = ["race", "results", "transfers", "people", "tech", "business", "rules", "rumour", "feature", "other"];
export const SUMMARY_WORDS = 60;
const DAY = 864e5;

// ---------------------------------------------------------------- text helpers
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”",
  ndash: "–", mdash: "—", hellip: "…", eacute: "é", egrave: "è", aacute: "á", iacute: "í", oacute: "ó", uacute: "ú", uuml: "ü", ouml: "ö", auml: "ä", ccedil: "ç", ntilde: "ñ", pound: "£", euro: "€" };
export function decode(s) {
  if (!s) return "";
  for (let i = 0; i < 2 && /&[#a-z0-9]+;/i.test(s); i++)
    s = s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
         .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
         .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m);
  return s;
}
export function stripHtml(s) {
  return decode(String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .replace(/\s*(Keep reading|Read more|Continue reading)\s*(»|…|\.\.\.)?\s*$/i, "")
    .replace(/\s*The post .{3,200} appeared first on .{2,80}\.?\s*$/i, "")
    .trim();
}
export const words = (s) => (String(s || "").trim().match(/\S+/g) || []).length;
/** At most n words, ending on a full sentence where one fits. */
export function clampWords(s, n = SUMMARY_WORDS) {
  s = String(s || "").replace(/\s+/g, " ").trim();
  const w = s.split(" ");
  if (w.length <= n) return s;
  const cut = w.slice(0, n).join(" ");
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return end > cut.length * 0.55 ? cut.slice(0, end + 1) : cut.replace(/[,;:–—-]+$/, "") + "…";
}
/** One address per article: no tracking parameters, no #fragment, no trailing slash, lower-case host. */
export function canonicalUrl(u) {
  try {
    const x = new URL(String(u).trim());
    x.hash = ""; x.hostname = x.hostname.toLowerCase();
    for (const k of [...x.searchParams.keys()]) if (/^(utm_|fbclid|gclid|mc_|ref$|cmpid|icid|at_)/i.test(k)) x.searchParams.delete(k);
    let s = x.toString(); if (s.endsWith("/") && x.pathname !== "/") s = s.slice(0, -1);
    return s.replace(/\?$/, "");
  } catch { return null; }
}
export const keyOf = (url) => crypto.createHash("sha1").update(url).digest("base64url").slice(0, 16);
const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// ---------------------------------------------------------------- feed parsing (RSS 2.0, Atom, news sitemaps, news pages)
const esc = (t) => t.replace(/[:.]/g, (c) => "\\" + c);
function tag(block, name) {
  const m = block.match(new RegExp(`<${esc(name)}(?:\\s[^>]*)?>([\\s\\S]*?)</${esc(name)}>`, "i"));
  return m ? m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1").trim() : "";
}
function tags(block, name) {
  const out = [], re = new RegExp(`<${esc(name)}(?:\\s[^>]*)?>([\\s\\S]*?)</${esc(name)}>`, "gi"); let m;
  while ((m = re.exec(block))) out.push(m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1").trim());
  return out;
}
function attrs(block, name) {
  const out = [], re = new RegExp(`<${esc(name)}\\s([^>]*?)/?>`, "gi"); let m;
  while ((m = re.exec(block))) {
    const a = {}, ar = /([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g; let n;
    while ((n = ar.exec(m[1]))) a[n[1].toLowerCase()] = decode(n[3] ?? n[4]);
    out.push(a);
  }
  return out;
}
const isImg = (u, type) => !!u && /^https?:\/\//.test(u) && (/^image\//i.test(type || "") || /\.(jpe?g|png|webp|avif|gif)(\?|$)/i.test(u));
function pickImage(block, html) {
  for (const a of attrs(block, "enclosure")) if (isImg(a.url, a.type)) return a.url;
  for (const a of attrs(block, "media:content")) if (a.url && (a.medium === "image" || isImg(a.url, a.type))) return a.url;
  for (const a of attrs(block, "media:thumbnail")) if (a.url) return a.url;
  const m = (html || "").match(/<img[^>]+src=["']([^"']+)["']/i);
  return m && /^https?:\/\//.test(decode(m[1])) ? decode(m[1]) : null;
}
const toMs = (s) => { const t = Date.parse(String(s || "").trim()); return Number.isFinite(t) ? t : null; };

/** Items from an RSS or Atom document. */
export function parseFeed(xml) {
  xml = String(xml || "");
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  return blocks.map((b) => {
    const atomLink = attrs(b, "link").find((a) => a.href && (!a.rel || a.rel === "alternate"));
    const link = decode(tag(b, "link")) || (atomLink && atomLink.href) || (/^https?:/.test(tag(b, "guid")) ? decode(tag(b, "guid")) : "");
    const html = tag(b, "content:encoded") || tag(b, "description") || tag(b, "summary") || tag(b, "content");
    return {
      title: stripHtml(tag(b, "title")),
      url: link.trim(),
      published: toMs(tag(b, "pubDate") || tag(b, "published") || tag(b, "dc:date") || tag(b, "updated")),
      excerpt: stripHtml(tag(b, "description") || tag(b, "summary") || html).slice(0, 900),
      image: pickImage(b, decode(html)),
      cats: [...tags(b, "category").map(stripHtml), ...attrs(b, "category").map((a) => a.term || "").filter(Boolean)],
    };
  }).filter((i) => i.title && i.url);
}
/** Items from a Google News sitemap, or failing that the links on a news index page. */
export function parseScrape(doc, src) {
  doc = String(doc || "");
  if (/<urlset[\s>]/i.test(doc)) {
    return (doc.match(/<url>[\s\S]*?<\/url>/gi) || []).map((b) => ({
      url: decode(tag(b, "loc")), title: stripHtml(tag(b, "news:title")),
      published: toMs(tag(b, "news:publication_date") || tag(b, "lastmod")),
      image: decode(tag(b, "image:loc")) || null, excerpt: "", cats: [],
    })).filter((i) => i.url && i.title).slice(0, 40);
  }
  const re = new RegExp(src.linkPattern || "^https?://"), seen = new Set(), out = [];
  const ar = /<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi; let m;
  while ((m = ar.exec(doc)) && out.length < 30) {
    let u; try { u = new URL(decode(m[1]), src.home).toString(); } catch { continue; }
    const t = stripHtml(m[2]);
    if (!re.test(u) || seen.has(u) || t.length < 25 || t.length > 200) continue;
    seen.add(u); out.push({ url: u, title: t, published: null, image: null, excerpt: "", cats: [] });
  }
  return out;
}
/** og:image, og:description and the publish time from the top of an article page. */
export function parseMeta(html) {
  html = String(html || "").slice(0, 400000);
  const metas = attrs(html, "meta");
  const get = (...names) => { for (const n of names) { const a = metas.find((x) => (x.property || x.name || "").toLowerCase() === n); if (a && a.content) return a.content.trim(); } return null; };
  const img = get("og:image:secure_url", "og:image", "twitter:image", "twitter:image:src");
  return { image: img && /^https?:\/\//.test(img) ? img : null, description: get("og:description", "description", "twitter:description"),
           published: toMs(get("article:published_time", "og:article:published_time", "datepublished", "date")) };
}

// ---------------------------------------------------------------- what an item is about
const F1_RE = /\b(f1|formula (1|one)|grand prix|gp)\b/i;
const OTHER_RE = /\b(motogp|indycar|nascar|formula e|wec|le mans|wrc|rally|wsbk|superbike|btcc|imsa|supercars|f2|f3)\b/i;
export function entities(text) {
  const t = " " + fold(text).replace(/[^a-z0-9]+/g, " ") + " ";
  const teams = new Set(), drivers = new Set();
  for (const d of DRIVERS) if (t.includes(" " + d.id + " ")) { drivers.add(d.id); }
  for (const tm of TEAMS) if (tm.words.concat(tm.also || []).some((w) => t.includes(" " + w + " "))) teams.add(tm.id);
  return { teams: [...teams], drivers: [...drivers] };
}
export function isF1(item) {
  const head = item.title + " " + item.cats.join(" ");
  const e = entities(item.title + " " + item.excerpt);
  if (F1_RE.test(head) || e.drivers.length || e.teams.length) return !(OTHER_RE.test(item.title) && !F1_RE.test(item.title) && !e.drivers.length);
  return false;
}

// ---------------------------------------------------------------- same story?
const STOP = new Set(("a an the and or but of in on at to for from by with as is are was were be been it its it's this that these those his her their " +
  "he she they we you i not no yes after before over under into out up down off about than then so if will would could should can may might " +
  "f1 formula one 1 grand prix gp says said say reveals revealed explains admits insists claims new first last year season team teams driver drivers " +
  "2025 2026 2027 2028 2030 why how what who when where report reports reported latest news video watch live").split(" "));
const SYN = { resign: "leave", resigns: "leave", resignation: "leave", quit: "leave", quits: "leave", exit: "leave", exits: "leave", depart: "leave", departs: "leave",
  departure: "leave", leaves: "leave", leaving: "leave", axe: "leave", axed: "leave", sacked: "leave", steps: "leave", joins: "join", joining: "join", signs: "join",
  sign: "join", signed: "join", hire: "join", hires: "join", appoint: "join", appoints: "join", appointed: "join", confirms: "confirm", confirmed: "confirm",
  announces: "confirm", announce: "confirm", announced: "confirm", unveil: "reveal", unveils: "reveal", wins: "win", won: "win", victory: "win", boss: "principal",
  tp: "principal", penalty: "penalty", penalised: "penalty", penalized: "penalty", v8s: "v8", engines: "engine" };
export function tokens(title) {
  const out = new Set();
  for (let w of fold(title).replace(/['’]s\b/g, "").replace(/[^a-z0-9]+/g, " ").split(" ")) {
    if (!w || STOP.has(w)) continue;
    w = SYN[w] || w;
    if (w.length > 4) w = w.replace(/ies$/, "y").replace(/(ing|ed|es|s)$/, "");
    if (w.length > 1 && !STOP.has(w)) out.add(w);
  }
  return out;
}
/** People and places named in a headline or excerpt (Togninalli, Lambiase, Vigna …): capitalised words that aren't the
 *  first word, a team name or a common word. Drivers on the grid are added by entities(). */
const TEAM_WORDS = new Set(TEAMS.flatMap((t) => fold(t.name).split(" ")).concat(["bull", "bulls", "racing", "scuderia", "sauber", "f1", "fia", "grand", "prix"]));
const COMMON = new Set("fresh early former inside exclusive breaking analysis watch revealed explained ranking rating ratings report verdict could should would however meanwhile although despite while after before during today tomorrow monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december there their these those then this that what when where which while with without".split(" "));
function names(text) {
  const out = new Set();
  for (const sentence of String(text || "").split(/(?<=[.!?:])\s+/)) {
    sentence.replace(/[^\p{L}\p{N}' -]/gu, " ").split(/\s+/).forEach((w, i) => {
      const f = fold(w).replace(/'s$/, "");
      if ((i > 0 || f.length >= 5) && /^\p{Lu}\p{Ll}{3,}/u.test(w) && !STOP.has(f) && !COMMON.has(f) && !TEAM_WORDS.has(f)) out.add(f);
    });
  }
  return out;
}
function profile(titles, excerpts) {
  const tk = new Set(), named = new Set(), people = new Set();
  for (const t of titles) { tokens(t).forEach((x) => tk.add(x)); names(t).forEach((x) => named.add(x)); }
  entities(titles.join(" ")).drivers.forEach((d) => named.add(d));
  named.forEach((x) => people.add(x));
  for (const x of excerpts) names(x).forEach((n) => people.add(n));
  entities(excerpts.join(" ")).drivers.forEach((d) => people.add(d));
  return { tk, named, people, teams: new Set(entities(titles.join(" ")).teams) };
}
const jac = (a, b) => { let i = 0; for (const x of a) if (b.has(x)) i++; const u = a.size + b.size - i; return u ? i / u : 0; };
const ovl = (a, b) => { let i = 0; for (const x of a) if (b.has(x)) i++; return Math.min(a.size, b.size) ? i / Math.min(a.size, b.size) : 0; };
/** 0..1: how likely an item reports the same event as a story, with the headline-word overlap on its own.
 *  Headline words count most; shared people help; a shared team alone is weak evidence. */
export function match(item, story) {
  const a = profile([item.title], [item.excerpt || ""]), b = profile(story.sources.map((s) => s.title), story.sources.map((s) => s.excerpt || ""));
  const j = jac(a.tk, b.tk);
  return { score: +(0.6 * j + 0.25 * ovl(a.named, b.named) + 0.1 * ovl(a.people, b.people) + 0.05 * ovl(a.teams, b.teams)).toFixed(3), j };
}
export const similarity = (item, story) => match(item, story).score;
/** Clear enough to merge without asking Claude. */
const sameClear = (m) => m.score >= SAME && m.j >= 0.3;
export const SAME = 0.6, MAYBE = 0.1, WINDOW = 2 * DAY;

/** Joins cards about the same event that the headline score missed, because outlets word headlines so differently
 *  ("Alpine sets date to reveal Gucci livery" / "Alpine confirms new full name and launch date"). Two cards join when
 *  they are about a day apart at most, from different outlets, not about different teams, and either
 *    - share a rare name (Gucci, Cowell, Scheckter …): in both headlines, or in one of them with the same team or driver. A name one outlet keeps writing about
 *      (Horner, Lambiase, Daytona) is a running saga, not one event, so it doesn't count; or
 *    - share a good part of their headline words.
 *  Runs over the whole recent list each time, so cards made before a clue arrived are joined too. */
export const JOIN_HOURS = 30;
export function joinStories(stories) {
  const H = 36e5, info = new Map(), saga = new Map();
  const look = (s) => {
    const titles = s.sources.map((x) => x.title), ex = s.sources.map((x) => x.excerpt || "");
    const inTitle = new Set(titles.flatMap((t) => [...names(t)])), all = new Set([...inTitle, ...ex.flatMap((t) => [...names(t)])]);
    const e = entities(titles.concat(ex).join(" ")), et = entities(titles.join(" "));
    const tk = new Set(titles.flatMap((t) => [...tokens(t)]));
    return { inTitle, all, who: new Set([...e.teams, ...e.drivers]), teams: new Set([...et.teams, ...et.drivers.map((d) => DRIVERS.find((x) => x.id === d).team)]), tk, sids: new Set(s.sources.map((x) => x.sid)) };
  };
  for (const s of stories) {
    info.set(s, look(s));
    for (const x of s.sources) {
      const t = names(x.title), all = new Set([...t, ...names(x.excerpt || "")]);
      for (const n of all) { if (!saga.has(n)) saga.set(n, {}); const c = saga.get(n); c[x.sid] = (c[x.sid] || 0) + (t.has(n) ? 1 : 0.5); }
    }
  }
  // drivers and team bosses are in the news every day, so sharing one proves nothing
  const daily = new Set([...DRIVERS.flatMap((d) => fold(d.name).split(" ")), ...TEAMS.flatMap((t) => t.words.flatMap((w) => w.split(" "))),
    "horner", "christian", "steiner", "guenther", "elkann", "domenicali", "marko", "honda", "netflix", "sky",
    // places, nationalities, holidays and events: two stories can both mention Miami or Christmas and have nothing in common
    ..."bahrain saudi arabia arabian jeddah australia australian melbourne japan japanese suzuka china chinese shanghai miami canada canadian montreal monaco portugal portuguese portimao britain british london silverstone austria austrian belgium belgian hungary hungarian budapest italy italian monza imola spain spanish madrid barcelona azerbaijan baku turkey turkish istanbul singapore austin texas american america mexico mexican brazil brazilian paulo vegas qatar abu dhabi dutch netherlands zandvoort france french germany german europe european india indian milan paris christmas xmas year years eve winter summer spring autumn world championship champion champions constructors sprint daytona dakar indianapolis motogp indycar nascar concorde agreement talk today review roundup quiz".split(" ")]);
  const rare = (n) => !daily.has(n) && Math.max(...Object.values(saga.get(n) || { x: 9 })) < 2;
  const hit = (a, b) => { for (const x of a) if (b.has(x)) return true; return false; };
  const same = (A, B, a, b) => {
    if (Math.abs(A.published - B.published) > JOIN_HOURS * H || hit(a.sids, b.sids)) return false;
    if (a.teams.size && b.teams.size && !hit(a.teams, b.teams)) return false;
    const shared = [...a.tk].filter((x) => b.tk.has(x)).length;
    if (shared >= 3 && jac(a.tk, b.tk) >= 0.42) return true;
    if ([...a.inTitle].some((n) => b.inTitle.has(n) && rare(n))) return true;
    if (!hit(a.who, b.who)) return false;
    return [...a.all].some((n) => b.all.has(n) && (a.inTitle.has(n) || b.inTitle.has(n)) && rare(n));
  };
  const out = [];
  for (const s of [...stories].sort((a, b) => a.published - b.published)) {
    const b = info.get(s), home = out.find((o) => same(o, s, info.get(o), b));
    if (!home) { out.push(s); continue; }
    home.sources = home.sources.concat(s.sources).sort((x, y) => x.published - y.published);
    home.updated = Math.max(home.updated, s.updated);
    if (!home.image && s.image) home.image = s.image;
    for (const k of ["teams", "drivers"]) home[k] = [...new Set([...(home[k] || []), ...(s[k] || [])])];
    if (home.topic === "other") home.topic = s.topic;
    home.major = home.major || s.major; home.pushedAt = home.pushedAt || s.pushedAt;
    info.set(home, look(home));
  }
  return out.sort((a, b) => b.published - a.published);
}

// ---------------------------------------------------------------- the Claude step
export const CLAUDE_MODEL = "claude-haiku-5-5";
const SYSTEM = `You write the news cards for Pit Wall F1, an unofficial Formula 1 fan site.
You get one new article (the outlet's headline and feed excerpt) and a few recent stories already on the site.
1. same_story_as: if the new article reports the same news event as one of the recent stories (the same event, not merely the same team or person), give that story's id. Otherwise "none".
2. headline: a fresh headline, at most 12 words, plain and factual. No clickbait, no quotes marks around the whole thing.
3. summary: at most ${SUMMARY_WORDS} words of plain English for a fan who has not read the article. Use only facts stated in the given headline and excerpt; never add facts, numbers, dates, quotes or background from memory. Do not copy any run of more than five words from the excerpt: write it fresh. Attribute reported or exclusive claims to the outlet by name ("Autosport reports…"). Present rumours as rumours. If you only have a headline, write one or two short sentences and nothing more.
4. teams, drivers: only those the article is actually about, using the given ids. topic: the best fit.`;
function cardTool() {
  return {
    name: "news_card", description: "Save the card for this article.",
    input_schema: { type: "object", required: ["same_story_as", "headline", "summary", "teams", "drivers", "topic"], properties: {
      same_story_as: { type: "string", description: 'A recent story id, or "none".' },
      headline: { type: "string" }, summary: { type: "string" },
      teams: { type: "array", items: { type: "string", enum: TEAMS.map((t) => t.id) } },
      drivers: { type: "array", items: { type: "string", enum: DRIVERS.map((d) => d.id) } },
      topic: { type: "string", enum: TOPICS } } },
  };
}
/** Returns an async (payload) => card function, or null when no key is set (then cards use the outlet's headline only). */
export function claudeClient({ apiKey, fetchFn = fetch, model = CLAUDE_MODEL, timeoutMs = 15000 }) {
  if (!apiKey) return null;
  return async function card(payload) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const r = await fetchFn("https://api.anthropic.com/v1/messages", {
        method: "POST", signal: ctl.signal,
        headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model, max_tokens: 500, system: SYSTEM, tools: [cardTool()], tool_choice: { type: "tool", name: "news_card" },
          messages: [{ role: "user", content: JSON.stringify(payload) }] }),
      });
      if (!r.ok) throw new Error(`claude ${r.status}: ${(await r.text()).slice(0, 200)}`);
      const j = await r.json(); const use = (j.content || []).find((c) => c.type === "tool_use");
      if (!use) throw new Error("claude: no card");
      return use.input;
    } finally { clearTimeout(t); }
  };
}
function cardPayload(item, candidates, extra) {
  return {
    new_article: { outlet: item.source, headline: item.title, excerpt: (item.excerpt || "").slice(0, 700) || null,
                   published: item.published ? new Date(item.published).toISOString() : null },
    ...(extra ? { also_reported_by: extra } : {}),
    recent_stories: candidates.map((s) => ({ id: s.id, headline: s.headline, summary: s.summary || "", outlet_headlines: s.sources.map((x) => x.title).slice(0, 3) })),
  };
}
function cleanCard(c, item) {
  const ok = (a, list) => Array.isArray(a) ? a.filter((x) => list.includes(x)) : [];
  const head = String(c.headline || "").replace(/^["“']|["”']$/g, "").trim();
  return { same_story_as: typeof c.same_story_as === "string" ? c.same_story_as.trim() : "none",
           headline: head && words(head) <= 16 ? head : item.title, summary: clampWords(c.summary), teams: ok(c.teams, TEAMS.map((t) => t.id)),
           drivers: ok(c.drivers, DRIVERS.map((d) => d.id)), topic: TOPICS.includes(c.topic) ? c.topic : "other" };
}

// ---------------------------------------------------------------- stories
function guessTopic(t) {
  if (/\b(rumou?rs?|gossip|linked|in talks|set to|could|eyeing|considering|reportedly)\b/i.test(t)) return "rumour";
  if (/\b(joins?|signs?|leaves?|departs?|exit|resigns?|replace|appointed|contract|seat)\b/i.test(t)) return "people";
  if (/\b(upgrade|wing|floor|engine|power unit|aero|technical|tech)\b/i.test(t)) return "tech";
  if (/\b(wins?|pole|qualifying|practice|race|grid|podium|crash|penalty)\b/i.test(t)) return "race";
  return "other";
}
const srcOf = (it) => ({ sid: it.sid, name: it.source, url: it.url, title: it.title, excerpt: it.excerpt || "", published: it.published || it.firstSeen });
function newStory(item, card, by) {
  const e = entities(item.title + " " + item.excerpt);
  const teams = new Set([...(card ? card.teams : []), ...e.teams]);
  const drivers = new Set([...(card ? card.drivers : []), ...e.drivers]);
  drivers.forEach((d) => teams.add(DRIVERS.find((x) => x.id === d).team));
  const t = item.published || item.firstSeen;
  return {
    id: keyOf(item.key + ":story").slice(0, 10), headline: card ? card.headline : item.title, summary: card ? card.summary : null,
    by: card ? by : null, input: item.excerpt ? "excerpt" : "title",
    image: item.image ? { url: item.image, credit: item.source, link: item.url } : null,
    teams: [...teams], drivers: [...drivers], topic: card ? card.topic : guessTopic(item.title),
    published: t, updated: t, sources: [srcOf(item)], major: false, pushedAt: null, redo: false,
  };
}
function addToStory(story, item) {
  if (story.sources.some((s) => s.sid === item.sid)) return false; // one article per outlet on a card
  story.sources.push(srcOf(item));
  story.sources.sort((a, b) => a.published - b.published);
  const t = item.published || item.firstSeen;
  story.published = Math.min(story.published, t); story.updated = Math.max(story.updated, t);
  if (!story.image && item.image) story.image = { url: item.image, credit: item.source, link: item.url };
  const e = entities(item.title);
  e.teams.forEach((x) => { if (!story.teams.includes(x)) story.teams.push(x); });
  if (story.input === "title" && item.excerpt) story.redo = true; // a richer excerpt arrived: rewrite the summary next run
  return true;
}
/** Three or more outlets reporting it within 30 minutes of each other. */
export function isMajor(story) {
  const ts = story.sources.map((s) => s.published).sort((a, b) => a - b);
  for (let i = 0; i + 2 < ts.length; i++) if (ts[i + 2] - ts[i] <= 30 * 60e3) return true;
  return false;
}

// ---------------------------------------------------------------- one run
async function withTimeout(p, ms) { let t; try { return await Promise.race([p, new Promise((_, r) => { t = setTimeout(() => r(new Error("timeout")), ms); })]); } finally { clearTimeout(t); } }
async function pool(list, n, fn) { const out = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (i < list.length) { const k = i++; out[k] = await fn(list[k], k).catch((e) => ({ error: e })); } })); return out; }

async function fetchText(fetchFn, url, { etag, lastModified, timeoutMs = 9000, maxBytes = 3e6 } = {}) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const h = { "user-agent": "PitWallF1-News/1.0 (+https://pitwallf1.in/news)", accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, text/html;q=0.8, */*;q=0.5" };
    if (etag) h["if-none-match"] = etag; if (lastModified) h["if-modified-since"] = lastModified;
    const r = await fetchFn(url, { headers: h, signal: ctl.signal, redirect: "follow" });
    if (r.status === 304) return { status: 304 };
    if (!r.ok) return { status: r.status };
    const text = (await r.text()).slice(0, maxBytes);
    return { status: r.status, text, etag: r.headers.get("etag"), lastModified: r.headers.get("last-modified") };
  } finally { clearTimeout(t); }
}

/** Reads one outlet. Returns { items, health }; never throws. */
export async function readSource(src, health, fetchFn) {
  health = { ok: false, fails: 0, ...(health || {}) };
  const order = health.url && src.urls.includes(health.url) ? [health.url, ...src.urls.filter((u) => u !== health.url)] : src.urls;
  let lastErr = "no url";
  for (const url of order) {
    try {
      const r = await fetchText(fetchFn, url, url === health.url ? health : {});
      if (r.status === 304) return { items: [], health: { ...health, ok: true, fails: 0, lastOk: Date.now(), lastCount: 0, lastError: null } };
      if (!r.text) { lastErr = `HTTP ${r.status}`; continue; }
      const items = src.kind === "scrape" ? parseScrape(r.text, src) : parseFeed(r.text);
      if (!items.length) { lastErr = "no items"; continue; }
      return { items, health: { ok: true, fails: 0, url, etag: r.etag || null, lastModified: r.lastModified || null, lastOk: Date.now(), lastCount: items.length, lastError: null } };
    } catch (e) { lastErr = e.name === "AbortError" ? "timeout" : String(e.message || e).slice(0, 120); }
  }
  return { items: [], health: { ...health, ok: false, fails: (health.fails || 0) + 1, lastError: lastErr, lastFail: Date.now() } };
}

/**
 * One ingest run. Everything it needs is passed in, so tests can replay recorded feeds.
 *   store  { get(key) -> json|null, set(key, json) }
 *   card   Claude client from claudeClient(), or null
 *   send   async (story) -> void, called for each new major story (the push)
 */
export async function runIngest({ store, fetchFn, card = null, send = null, sources, now = Date.now(), log = console.log,
                                  budgetMs = 21000, perRun = 24, dailyCap = 600, maxAgeMs = 3 * DAY, keepMs = 10 * DAY, bigMs = 60 * DAY, windowMs = WINDOW }) {
  const t0 = Date.now(), left = () => budgetMs - (Date.now() - t0);
  const state = (await store.get("state")) || { v: 1, seeded: false, seen: {}, queue: [], src: {}, usage: { day: "", calls: 0 }, pushes: [], runs: 0 };
  let stories = (await store.get("stories")) || [];
  const report = { sources: {}, fresh: 0, merged: 0, created: 0, claude: 0, errors: [] };
  const today = new Date(now).toISOString().slice(0, 10);
  if (state.usage.day !== today) state.usage = { day: today, calls: 0 };

  // 1. read every outlet at once; a failure is logged and skipped
  const reads = await Promise.all(sources.map((s) => readSource(s, state.src[s.id], fetchFn).then((r) => [s, r])));
  for (const [s, r] of reads) {
    state.src[s.id] = r.health; report.sources[s.id] = r.health.ok ? r.items.length : "FAIL " + r.health.lastError;
    if (!r.health.ok) log(`news: ${s.id} failed (${r.health.lastError}, ${r.health.fails} in a row)`);
    for (const it of r.items) {
      const url = canonicalUrl(it.url); if (!url) continue;
      const key = keyOf(url); if (state.seen[key]) continue;
      state.seen[key] = now;
      const item = { key, sid: s.id, source: s.name, url, title: it.title.slice(0, 220), excerpt: it.excerpt || "", image: it.image || null,
                     published: it.published && it.published <= now + 36e5 ? it.published : null, firstSeen: now, cats: it.cats || [], tries: 0, meta: !!s.needsMeta,
                     seed: !state.seeded };
      if (item.published && now - item.published > maxAgeMs) continue;
      if (s.f1Only && !isF1(item)) continue;
      if (s.skip && new RegExp(s.skip, "i").test(item.title)) continue;
      state.queue.push(item); report.fresh++;
    }
  }
  // forget addresses after 10 days, keep the queue bounded
  for (const [k, t] of Object.entries(state.seen)) if (now - t > 10 * DAY) delete state.seen[k];
  state.queue = state.queue.filter((i) => now - (i.published || i.firstSeen) < maxAgeMs)
                           .sort((a, b) => (b.published || b.firstSeen) - (a.published || a.firstSeen)).slice(0, 400);

  // 2. image and date from the article page where the feed has none
  const needMeta = state.queue.filter((i) => (i.meta || !i.image) && !i.metaTried).slice(0, 12);
  await pool(needMeta, 6, async (i) => {
    i.metaTried = true;
    const r = await fetchText(fetchFn, i.url, { timeoutMs: 5000, maxBytes: 400000 }).catch(() => null);
    if (!r || !r.text) return;
    const m = parseMeta(r.text);
    if (!i.image && m.image) i.image = m.image;
    if (!i.published && m.published) i.published = m.published;
    if (!i.excerpt && m.description) i.excerpt = stripHtml(m.description).slice(0, 600);
  });

  // 3. group the queue into stories. Clear matches merge for free; the rest go to Claude with the closest stories.
  const recent = () => stories.filter((s) => now - s.updated < windowMs);
    // an undated article from the very first fill is back catalogue of unknown age: don't show it as "just now"
  state.queue = state.queue.filter((i) => !(i.seed && !i.published && i.metaTried));
  const ready = state.queue.filter((i) => !i.meta || i.metaTried);
  const budgetCalls = Math.max(0, Math.min(perRun, dailyCap - state.usage.calls));
  const done = new Set();
  // the newest articles first (the top of the page fills first), but grouped oldest-first, so the first report of
  // an event founds its story and later reports and reactions join it
  let pending = ready.slice(0, card ? budgetCalls * 3 : ready.length).reverse(), used = 0;
  // in waves: an article that might be the same as one that is itself new in this wave waits for the next wave,
  // when that one is a story Claude can compare it with
  for (let wave = 0; pending.length && wave < 6 && left() > 6000; wave++) {
    const leaders = [], later = [];
    for (const item of pending) {
      // an outlet's second article on a story is a different article (a follow-up, a reaction): never merge those
      const scored = recent().filter((s) => !s.sources.some((x) => x.sid === item.sid)).map((s) => [s, match(item, s)]).sort((x, y) => y[1].score - x[1].score);
      if (scored.length && sameClear(scored[0][1])) { if (addToStory(scored[0][0], item)) report.merged++; done.add(item.key); continue; }
      const peers = leaders.filter((l) => !l.sids.has(item.sid)).map((l) => [l, match(item, l.proto)]).sort((x, y) => y[1].score - x[1].score);
      if (peers.length && sameClear(peers[0][1])) { const l = peers[0][0]; l.followers.push(item); l.sids.add(item.sid); l.proto.sources.push({ title: item.title, excerpt: item.excerpt }); done.add(item.key); continue; }
      if (card && peers.length && peers[0][1].score >= MAYBE) { later.push(item); continue; }
      if (card && used + leaders.length >= budgetCalls) continue; // wait for the next run
      const candidates = scored.filter(([, m]) => m.score >= MAYBE).slice(0, 5).map(([x]) => x);
      leaders.push({ item, candidates, followers: [], sids: new Set([item.sid]), proto: { sources: [{ title: item.title, excerpt: item.excerpt }] } });
      done.add(item.key);
    }
    if (!card) {
      for (const l of leaders) { const st = newStory(l.item, null, null); stories.unshift(st); report.created++; for (const f of l.followers) addToStory(st, f); }
      break;
    }
    used += leaders.length;
    const results = await pool(leaders, 5, async (l) => {
      if (left() < 4000) throw new Error("out of time");
      state.usage.calls++; report.claude++;
      return cleanCard(await withTimeout(card(cardPayload(l.item, l.candidates)), 15000), l.item);
    });
    leaders.forEach((l, k) => {
      const c = results[k], { item, candidates, followers } = l;
      if (!c || c.error) { // try again next run; after three failures, publish with the outlet's headline
        report.errors.push(String((c && c.error && c.error.message) || "no card").slice(0, 160));
        item.tries = (item.tries || 0) + 1;
        if (item.tries < 3) { done.delete(item.key); followers.forEach((f) => done.delete(f.key)); return; }
      }
      const good = c && !c.error;
      const same = good && c.same_story_as !== "none" && candidates.find((x) => x.id === c.same_story_as);
      let story;
      if (same) { story = same; if (addToStory(story, item)) report.merged++; }
      else { story = newStory(item, good ? c : null, CLAUDE_MODEL); stories.unshift(story); report.created++; }
      for (const f of followers) if (addToStory(story, f)) report.merged++;
    });
    pending = later;
  }
  // stories whose summary was written from a headline alone, now that a fuller excerpt is in
  if (card) {
    const redo = stories.filter((s) => s.redo).slice(0, Math.max(0, budgetCalls - used));
    const res = await pool(redo, 5, async (st) => {
      if (left() < 4000) throw new Error("out of time");
      state.usage.calls++; report.claude++;
      const first = st.sources.find((x) => x.excerpt) || st.sources[0];
      const it = { source: first.name, title: first.title, excerpt: first.excerpt, published: first.published };
      return cleanCard(await withTimeout(card(cardPayload(it, [], st.sources.filter((x) => x !== first).map((x) => ({ outlet: x.name, headline: x.title })))), 15000), it);
    });
    redo.forEach((st, k) => { const c = res[k]; if (c && !c.error) Object.assign(st, { headline: c.headline, summary: c.summary, by: CLAUDE_MODEL, input: "excerpt", redo: false }); });
  }
  state.queue = state.queue.filter((i) => !done.has(i.key));

  // 4. join cards about the same event, prune, then spot the big stories
  const isNew = (s) => now - s.updated < 3 * DAY, before = stories.length;
  stories = joinStories(stories.filter(isNew)).concat(stories.filter((s) => !isNew(s)));
  report.joined = before - stories.length;
  // a story several outlets covered is still worth finding weeks later (Gucci and Alpine fell off the page after a week)
  stories = stories.filter((s) => now - s.updated < (isBig(s) ? Math.max(bigMs, keepMs) : keepMs)).sort((a, b) => b.published - a.published);
  let small = 0; stories = stories.filter((s) => isBig(s) || ++small <= 700);
  state.pushes = (state.pushes || []).filter((t) => now - t < DAY);
  const pushes = [];
  for (const s of stories) {
    if (s.major || !isMajor(s)) continue;
    s.major = true;
    // only fresh news, never on the first fill, at most four a day
    if (state.seeded && now - s.published < 3 * 36e5 && !s.pushedAt && (s.summary || !card) && state.pushes.length < 4) {
      s.pushedAt = now; state.pushes.push(now); pushes.push(s);
    }
  }
  state.seeded = true; state.runs = (state.runs || 0) + 1; state.lastRun = now;

  const feed = buildFeed(stories, sources, state, now, !!card);
  await store.set("stories", stories); await store.set("state", state); await store.set("feed", feed);
  if (send) for (const s of pushes) { try { await send(s); } catch (e) { report.errors.push("push: " + String(e.message || e).slice(0, 100)); } }
  report.pushes = pushes.map((s) => s.id); report.queue = state.queue.length; report.ms = Date.now() - t0;
  return report;
}

export const isBig = (s) => !!s.major || s.sources.length >= 3;
export function buildFeed(stories, sources, state, now, summaries) {
  return {
    updated: new Date(now).toISOString(), summaries,
    sources: sources.map((s) => ({ id: s.id, name: s.name, home: s.home, ok: !!(state.src[s.id] && state.src[s.id].ok), lastOk: (state.src[s.id] && state.src[s.id].lastOk) || null })),
    // the newest 300, then every older big story that is still kept
    stories: stories.filter((s) => s.summary || !summaries || s.sources.length > 1 || now - s.updated > 30 * 60e3).filter((s, i) => i < 300 || isBig(s)).map(toCard),
  };
}
export const toCard = (s) => ({
  id: s.id, h: s.headline, s: s.summary || null, by: s.by || null,
  img: s.image ? { u: s.image.url, c: s.image.credit, l: s.image.link } : null,
  t: new Date(s.published).toISOString(), up: new Date(s.updated).toISOString(),
  teams: s.teams, drivers: s.drivers, topic: s.topic, major: !!s.major,
  src: s.sources.map((x) => ({ n: x.name, u: x.url })),
  k: searchWords(s),
});
/** What the page's search box looks through besides the headline: the outlets' own headlines and the names in their
 *  excerpts, so "gucci" finds "FIA confirm name change for F1 team after $150M deal". */
export function searchWords(s) {
  const seen = fold(s.headline), out = new Set();
  for (const x of s.sources) {
    if (fold(x.title) !== seen) fold(x.title).replace(/[^a-z0-9]+/g, " ").split(" ").forEach((w) => w.length > 2 && !seen.includes(w) && out.add(w));
    names(x.excerpt || "").forEach((w) => !seen.includes(w) && out.add(w));
  }
  return [...out].slice(0, 40).join(" ");
}
