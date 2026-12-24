// /api/leaderboard: the reaction test's top 20 (rules in ../lib/leaderboard-core.mjs)
//   GET                                   { top: [{ name, ms, t }], players, plays, active }
//   POST { a: "start" }                   a ticket for one go
//   POST { a: "result", k, id, ms, hold } counts the go; says how it compares, and gives a claim if it makes the top 20
//   POST { a: "name", claim, name }       puts the player on the board
// "blobs-v10" is @netlify/blobs 10: it can save only if nobody else saved first. The other functions stay on version 8.
import { getStore } from "blobs-v10";
import { handle } from "../lib/leaderboard-core.mjs";
import { RIVALS } from "../lib/rivals.mjs";

export default async (req) => {
  try { return await handle(req, getStore({ name: "leaderboard", consistency: "strong" }), Date.now(), RIVALS); }
  catch (e) { console.error("leaderboard", e); return new Response('{"error":"unavailable"}', { status: 503, headers: { "content-type": "application/json", "cache-control": "no-store" } }); }
};

export const config = { path: "/api/leaderboard", rateLimit: { windowLimit: 90, windowSize: 60, aggregateBy: ["ip", "domain"] } };
