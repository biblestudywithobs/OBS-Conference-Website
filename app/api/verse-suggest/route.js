// Verse autocomplete. Turns whatever the person types (a reference, remembered words, or a topic)
// into likely Bible references, trying in order:
//   1. Qwen 3 via Vercel AI Gateway (main)
//   2. a free model on OpenRouter (only if OPENROUTER_API_KEY is set)
//   3. bolls.life full-text Bible search (free, no key) so suggestions always work
// The models only suggest references; the verse text on the card always comes from bible-api.com.

const QWEN = process.env.VERSE_MODEL || "alibaba/qwen3-next-80b-a3b-instruct";
const FREE_MODEL = process.env.VERSE_FREE_MODEL || "google/gemma-4-31b-it:free";

const BOOKS = ["Genesis","Exodus","Leviticus","Numbers","Deuteronomy","Joshua","Judges","Ruth","1 Samuel","2 Samuel","1 Kings","2 Kings","1 Chronicles","2 Chronicles","Ezra","Nehemiah","Esther","Job","Psalms","Proverbs","Ecclesiastes","Song of Solomon","Isaiah","Jeremiah","Lamentations","Ezekiel","Daniel","Hosea","Joel","Amos","Obadiah","Jonah","Micah","Nahum","Habakkuk","Zephaniah","Haggai","Zechariah","Malachi","Matthew","Mark","Luke","John","Acts","Romans","1 Corinthians","2 Corinthians","Galatians","Ephesians","Philippians","Colossians","1 Thessalonians","2 Thessalonians","1 Timothy","2 Timothy","Titus","Philemon","Hebrews","James","1 Peter","2 Peter","1 John","2 John","3 John","Jude","Revelation"];

// Small per-instance limiter so the endpoint can't be used as a free LLM.
const hits = new Map();
function limited(ip) {
  const now = Date.now(), win = 60_000, max = 40;
  const h = (hits.get(ip) || []).filter((t) => now - t < win);
  h.push(now); hits.set(ip, h);
  if (hits.size > 5000) hits.clear();
  return h.length > max;
}

const SYSTEM = `You help people find Bible verses. The user types part of a reference, a few remembered words of a verse, or a topic.
Return ONLY JSON: {"suggestions":[{"ref":"Book C:V","preview":"first few words of the verse"}]} with up to 5 items, best match first.
Rules: use full English book names (e.g. "Psalms", "1 Corinthians"); "ref" is a single verse or a short range like "John 3:16-17" (max 5 verses);
only real, existing verses; "preview" is at most 12 words; if nothing fits, return {"suggestions":[]}.`;

const REF = /^(?:[123] )?[A-Za-z][A-Za-z ]+ \d{1,3}:\d{1,3}(?:-\d{1,3})?$/;

function clean(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : [])
    .map((s) => ({ ref: String(s?.ref || "").trim(), preview: String(s?.preview || "").trim().slice(0, 90) }))
    .filter((s) => REF.test(s.ref) && !seen.has(s.ref) && seen.add(s.ref))
    .slice(0, 5);
}

// OpenAI-compatible chat call; returns suggestions or throws.
async function askModel({ url, token, model, json }, q, label) {
  const r = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model, temperature: 0.1, max_tokens: 350,
      ...(json && { response_format: { type: "json_object" } }),
      messages: [{ role: "system", content: SYSTEM }, { role: "user", content: q }],
    }),
    signal: AbortSignal.timeout(7000),
  });
  if (!r.ok) throw new Error(`${label} ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const raw = (await r.json()).choices?.[0]?.message?.content || "";
  const parsed = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
  const out = clean(parsed.suggestions);
  if (!out.length) throw new Error(`${label}: no suggestions`);
  return out;
}

// Free full-text search (no key). Good for remembered words; topics match on the word.
async function searchBolls(q) {
  const u = `https://bolls.life/v2/find/KJV?search=${encodeURIComponent(q)}&match_case=false&match_whole=false&limit=5&page=1`;
  const r = await fetch(u, { signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`bolls ${r.status}`);
  const d = await r.json();
  return clean((d.results || []).map((v) => {
    const text = String(v.text || "").replace(/<S>\d+<\/S>/g, "").replace(/<sup>.*?<\/sup>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    return { ref: `${BOOKS[v.book - 1]} ${v.chapter}:${v.verse}`, preview: text.split(" ").slice(0, 12).join(" ") };
  }).filter((s) => !s.ref.startsWith("undefined")));
}

export async function POST(req) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
  if (limited(ip)) return Response.json({ suggestions: [], error: "slow_down" }, { status: 429 });

  let q = "";
  try { q = String((await req.json())?.q || "").trim().slice(0, 120); } catch {}
  if (q.length < 3) return Response.json({ suggestions: [] });

  const sources = [];
  const gw = process.env.AI_GATEWAY_API_KEY || req.headers.get("x-vercel-oidc-token") || process.env.VERCEL_OIDC_TOKEN;
  if (gw) sources.push(["qwen", () => askModel({ url: "https://ai-gateway.vercel.sh/v1/chat/completions", token: gw, model: QWEN, json: true }, q, "qwen")]);
  if (process.env.OPENROUTER_API_KEY) sources.push(["free-model", () => askModel({ url: "https://openrouter.ai/api/v1/chat/completions", token: process.env.OPENROUTER_API_KEY, model: FREE_MODEL, json: false }, q, "free-model")]);
  sources.push(["search", () => searchBolls(q)]);

  for (const [source, run] of sources) {
    try { return Response.json({ suggestions: await run(), source }); }
    catch (e) { console.error("verse-suggest", source, e?.message); }
  }
  return Response.json({ suggestions: [], error: "unavailable" }, { status: 502 });
}
