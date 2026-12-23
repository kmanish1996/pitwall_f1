// The outlets F1 News reads. Each one is polled every 5 minutes by netlify/functions/news-ingest.mjs.
//   urls    tried in order; the first that answers with items is used (and remembered as the working one)
//   kind    "rss" (RSS 2.0 or Atom) or "scrape" (a Google News sitemap or the outlet's news page)
//   f1Only  the feed also carries other series, so keep only items that are clearly about Formula 1
//   skip    leave out headlines that match (daily round-ups that repeat other stories)
//   needsMeta  the feed has no image and no date, so read them from the article's own og: tags
// Verified December 2026 (see docs/F1-NEWS.md). A dead or moved feed is logged and skipped; nothing else stops.
export const SOURCES = [
  { id: "f1com", name: "Formula1.com", home: "https://www.formula1.com/en/latest", needsMeta: true,
    urls: ["https://www.formula1.com/en/latest/all.xml"] },
  { id: "autosport", name: "Autosport", home: "https://www.autosport.com/f1/news/",
    urls: ["https://www.autosport.com/rss/f1/news/", "https://www.autosport.com/rss/feed/f1"] },
  { id: "motorsport", name: "Motorsport.com", home: "https://www.motorsport.com/f1/news/",
    urls: ["https://www.motorsport.com/rss/f1/news/"] },
  { id: "therace", name: "The Race", home: "https://www.the-race.com/formula-1/",
    urls: ["https://www.the-race.com/category/formula-1/feed/", "https://www.the-race.com/feed/"], f1Only: true },
  { id: "planetf1", name: "PlanetF1", home: "https://www.planetf1.com/news", kind: "scrape", needsMeta: true,
    urls: ["https://www.planetf1.com/news-sitemap.xml", "https://www.planetf1.com/sitemap-news.xml", "https://www.planetf1.com/news"],
    linkPattern: "^https://www\\.planetf1\\.com/news/[a-z0-9-]{12,}/?$" },
  { id: "crash", name: "Crash.net", home: "https://www.crash.net/f1/news",
    urls: ["https://www.crash.net/rss/f1", "https://www.crash.net/rss"], f1Only: true },
  { id: "racefans", name: "RaceFans", home: "https://www.racefans.net/",
    urls: ["https://www.racefans.net/feed/"], f1Only: true },
  { id: "bbc", name: "BBC Sport", home: "https://www.bbc.com/sport/formula1",
    urls: ["https://feeds.bbci.co.uk/sport/formula1/rss.xml"], f1Only: true },  // promotes other BBC programmes too
  { id: "sky", name: "Sky Sports", home: "https://www.skysports.com/f1/news",
    urls: ["https://www.skysports.com/rss/12433"] },
  { id: "rn365", name: "RacingNews365", home: "https://racingnews365.com/", needsMeta: true,
    urls: ["https://racingnews365.com/feed/news.xml"], f1Only: true, skip: "RacingNews365 Review" },
  // the extra feeds BoxBox reads (github.com/BrightDV/BoxBox)
  { id: "gpfans", name: "GPFans", home: "https://www.gpfans.com/en/f1-news/",
    urls: ["https://www.gpfans.com/en/rss.xml"], f1Only: true, skip: "F1 News Today$" },
  { id: "racer", name: "RACER", home: "https://racer.com/f1/",
    urls: ["https://racer.com/f1/feed/"] },
  { id: "msweek", name: "Motorsport Week", home: "https://www.motorsportweek.com/",
    urls: ["https://www.motorsportweek.com/feed/"], f1Only: true },
  { id: "checkered", name: "The Checkered Flag", home: "https://www.thecheckeredflag.co.uk/open-wheel/formula-1/",
    urls: ["https://www.thecheckeredflag.co.uk/open-wheel/formula-1/feed/"] },
];
