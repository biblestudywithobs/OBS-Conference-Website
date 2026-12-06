// Verse autocomplete: a Qwen 3 model (via Vercel AI Gateway) turns whatever the person types
// (a reference, a few words of a verse, or a topic) into likely Bible references. The model only
// suggests references; the verse text shown on the card always comes from bible-api.com.

const MODEL = process.env.VERSE_MODEL || "alibaba/qwen3-next-80b-a3b-instruct";
const GATEWAY = "https://ai-gateway.vercel.sh/v1/chat/completions";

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

export async function POST(req) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
  if (limited(ip)) return Response.json({ suggestions: [], error: "slow_down" }, { status: 429 });

  let q = "";
  try { q = String((await req.json())?.q || "").trim().slice(0, 120); } catch {}
  if (q.length < 3) return Response.json({ suggestions: [] });

  const token = process.env.AI_GATEWAY_API_KEY || req.headers.get("x-vercel-oidc-token") || process.env.VERCEL_OIDC_TOKEN;
  if (!token) return Response.json({ suggestions: [], error: "not_configured" }, { status: 503 });

  try {
    const r = await fetch(GATEWAY, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.1,
        max_tokens: 350,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: SYSTEM }, { role: "user", content: q }],
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) {
      console.error("verse-suggest gateway", r.status, (await r.text()).slice(0, 300));
      return Response.json({ suggestions: [], error: "unavailable" }, { status: 502 });
    }
    const data = await r.json();
    let out = [];
    try {
      const raw = data.choices?.[0]?.message?.content || "{}";
      out = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)).suggestions || [];
    } catch {}
    const seen = new Set();
    const suggestions = out
      .map((s) => ({ ref: String(s?.ref || "").trim(), preview: String(s?.preview || "").trim().slice(0, 90) }))
      .filter((s) => REF.test(s.ref) && !seen.has(s.ref) && seen.add(s.ref))
      .slice(0, 5);
    return Response.json({ suggestions });
  } catch (e) {
    console.error("verse-suggest", e?.message);
    return Response.json({ suggestions: [], error: "unavailable" }, { status: 502 });
  }
}
