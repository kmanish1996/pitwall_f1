# F1 News

`/news` shows the latest Formula 1 stories as cards in the style of Inshorts. Each card has:

- the outlet's own picture,
- a fresh headline,
- a 60-word summary,
- the publish time,
- a "Sources:" line linking to every outlet that reported the story.

Tapping a card opens the original article.

## How it works

```
every 5 min   netlify/functions/news-ingest.mjs   (Netlify scheduled function)
                │  read 14 outlets in parallel (RSS / Atom; PlanetF1 by its news sitemap or news page)
                │  skip addresses already seen (10-day memory); keep F1 items only from mixed feeds
                │  fill missing images and dates from the article's og: tags (Formula1.com, PlanetF1)
                │  group: clear matches merge on their own; possible matches go to Claude with the 5 closest stories
                │  Claude Haiku 5.5 writes the headline + 60-word summary and says "same story as …" or "new"
                │  3+ outlets within 30 minutes → a push to browsers that asked for big-story alerts
                ▼
Netlify Blobs  store "news": state · stories · feed
                ▼
/api/news      netlify/functions/news.mjs   (cached one minute at Netlify's edge)
                ▼
/news          index.html: section #p-news, nwInit() · filters · cards · "N new stories" every 2 minutes
```

All of the logic is in `netlify/lib/news-core.mjs`, which doesn't depend on Netlify. `node scripts/test_news.mjs` replays recorded copies of the Sky Sports, Autosport and Formula1.com feeds through it and checks:

- articles about the same event become one card, and different news about the same team stays separate;
- a dead feed or a timed-out feed is logged, and the other feeds still work;
- a second run adds nothing it has already seen;
- dates and images come from the article page when the feed has none;
- every summary is 60 words or fewer;
- a story from three outlets in 30 minutes sends exactly one notification, and none during the first fill.

Add `--cards tests/news/cards-preview.json` to run the Claude path with recorded cards in place of the API.

## Sources (checked December 2026)

| Outlet | Feed | Notes |
|---|---|---|
| Formula1.com | `https://www.formula1.com/en/latest/all.xml` | confirmed; no dates or images in the feed, so they come from each article's og: tags |
| Autosport | `https://www.autosport.com/rss/f1/news/` (backup `/rss/feed/f1`) | confirmed; images in `<enclosure>` |
| Motorsport.com | `https://www.motorsport.com/rss/f1/news/` | confirmed |
| The Race | `https://www.the-race.com/category/formula-1/feed/` (backup `/feed/`) | confirmed, F1 items only |
| PlanetF1 | news sitemap, then `https://www.planetf1.com/news` | no RSS feed of its own, so it is scraped; the most likely to break after a redesign |
| Crash.net | `https://www.crash.net/rss/f1` (backup `/rss`) | used by BoxBox |
| RaceFans | `https://www.racefans.net/feed/` | standard WordPress feed, F1 items only |
| BBC Sport | `https://feeds.bbci.co.uk/sport/formula1/rss.xml` | confirmed |
| RacingNews365 | `https://racingnews365.com/feed/news.xml` | confirmed 24 Dec 2026 (Atom, no images: read from the article page), F1 items only, daily review left out |
| Sky Sports | `https://www.skysports.com/rss/12433` | confirmed; images in `<enclosure>` |
| GPFans, RACER, Motorsport Week, The Checkered Flag | see `netlify/lib/news-sources.mjs` | the extra feeds BoxBox reads |

BoxBox (github.com/BrightDV/BoxBox) is an app, not a feed. We use the same public RSS feeds it reads. We don't use its Formula1.com access, which depends on the official app's private API key.

`/api/news?health=1` shows each outlet's last read: whether it worked, when it last worked, the last error, and how many items it returned.

## Storage (Netlify Blobs, store `news`)

| Key | What it holds |
|---|---|
| `state` | the seen addresses, the articles waiting for a summary, each outlet's health (ok, failures in a row, last error, ETag), today's Claude call count, and recent pushes |
| `stories` | the last 7 days of stories (at most 600), each with all of its source articles |
| `feed` | the public cards served by `/api/news` (latest 300) |

Card: `{ id, h (headline), s (summary), img {u, c (credit), l (link)}, t (first published), up, teams, drivers, topic, major, src [{n, u}] }`.

## Rules the code keeps

- **Summaries:** built only from the feed's headline and excerpt. The model is told not to add facts, not to copy runs of more than five words, to attribute claims to the outlet, and to present rumours as rumours. The server cuts anything over 60 words.
- **Pictures:** the outlet's own image is shown from the outlet's own server, never copied or edited, with "Image: outlet" linking to the article. If there is no image, a Pit Wall placeholder in the team's colour is used.
- **Failures:** one dead outlet never stops the rest. A Claude failure is retried in the next two runs; after that the card is published with the outlet's own headline.
- **Cost:** at most 24 Claude calls per run and 600 a day (`NEWS_DAILY_CAP`).
- **Pushes:** only for fresh stories (under 3 hours old), never during the first fill, and at most four a day.

## What you need to set up

1. **Anthropic API key:**
   1. Create a key at console.anthropic.com and add a few dollars of credit.
   2. In Netlify, go to Site configuration → Environment variables and add `ANTHROPIC_API_KEY`.

   Without a key, the feed still works, but cards show the outlet's headline and no summary.
   Expected cost on Haiku 5.5 ($0.10 / $0.50 per million tokens): about 150 stories a day × ~900 tokens, which is under $1 a month.
2. **Scheduler:** nothing to do. Netlify runs `news-ingest` every 5 minutes from its `config.schedule`, like the race-alerts job. The first run fills the page within a few runs (newest first).
3. **Push:** nothing new. It reuses the race-alerts keys and subscriptions. Visitors opt in with "🔔 Alert me to big stories" on /news, or by ticking "Big F1 stories" in the alerts dialog. Set `NEWS_PUSH=off` to pause news pushes.
4. **Optional:** set `NEWS_DAILY_CAP` to change the daily cap on Claude calls.
