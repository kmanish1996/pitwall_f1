// What may appear as a name on the public leaderboard.
// To take a name off the board, add it to REMOVED: it disappears within seconds of the next deploy and can't come back.
export const REMOVED = ["Site Check 1"];

const rot = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 84) % 26) + 97)).split(" ");
// insults and slurs in several languages, stored scrambled (ROT13): anywhere in a name, or only as a whole word
const ANYWHERE = rot("shpx fuvg ovgpu phag avttre avttn snttbg nffubyr onfgneq juber fyhg chffl cravf intvan cbea encvfg uvgyre anmv oybjwbo unaqwbo qvyqb wrexbss jnaxre obyybpx zbgures ergneq greebevfg znqnepubq znqepubq znqrepubq orurapubq ourapubq ouapubq onapubq orapubq puhgvln puhgvlr pubbgvln puhgzne oubfqv oubfnqv oubfev tnnaqh unenzv ynhqn yniqn wunng wunag pubqh onxpubq craqrwb pnoeba fpurvffr sbgmr nefpuybpu raphyr inssnaphyb fgebamb pnenyub oylng cvqbe");
const WHOLE = rot("nff nefr frk pbpx qvpx phz gvg gvgf snt ubzb xvxr cnxv puvax fcvp pbba genaal ubr nany nahf obbo obbof encr jnax puhg tnaq tnnaq tnaqh enaqv ybqn yhaq xnzvan chgn chgb zvreqn zreqr chgnva pnmmb cbeen plxn ofqx zxp ybqh xxx wvunq kkk xlf");
const STAFF = ["pitwall", "admin", "moderator", "official"]; // nobody plays as us

const plain = (s) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
const leet = (s) => s.replace(/[013457@$!]/g, (c) => ({ 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s", "!": "i" })[c]);
const squash = (s) => s.replace(/[^a-z]/g, "").replace(/(.)\1+/g, "$1");
const ANY2 = ANYWHERE.map(squash);

export function checkName(raw) {
  const name = String(raw ?? "").normalize("NFKC").replace(/[\p{Cc}\p{Co}\p{Cn}\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/gu, "").replace(/\s+/g, " ").trim();
  if ([...name].length < 2) return { error: "name_short" };
  if ([...name].length > 16) return { error: "name_long" };
  if (/\d[\d ._-]{5,}\d/.test(name) || /(www|https?|\.(com|in|net|org|io|me|gg|tv|xyz|co)\b)/i.test(name)) return { error: "name_private" }; // phone numbers, links
  if (!/^[\p{L}\p{M}\p{N}\u200C\u200D ._'-]+$/u.test(name) || !/\p{L}/u.test(name) || /\p{M}{4}/u.test(name)) return { error: "name_chars" };
  const p = plain(name), all = squash(leet(p).replace(/scunthorpe/g, "")), words = p.split(/[^\p{L}\p{N}]+/u).flatMap((w) => [w, leet(w).replace(/[^a-z]/g, "")]);
  if (ANY2.some((w) => all.includes(w)) || words.some((w) => WHOLE.includes(w)) || WHOLE.includes(p.replace(/[^a-z]/g, ""))) return { error: "name_blocked" };
  if (STAFF.some((w) => all.includes(squash(w))) || REMOVED.some((w) => plain(w) === p)) return { error: "name_blocked" };
  return { ok: name };
}
