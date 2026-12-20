// Server-only helpers: Gemini call with a model fallback chain, number validator, rate limit, cache.
// The API key lives in the GEMINI_API_KEY env var on the server and never reaches the browser.
import "server-only";

// Best free-tier text models first (Google pricing page, Dec 2026). Override with GEMINI_MODELS.
const MODELS = (process.env.GEMINI_MODELS || process.env.GEMINI_MODEL || "gemini-helium,gemini-4-hydrogen,gemini-3.8-flash,gemini-3.5-flash-lite")
  .split(",").map((m) => m.trim()).filter(Boolean);
const KEY = process.env.GEMINI_API_KEY || "";

const WINDOW_MS = 60_000;
const GLOBAL_PER_MIN = 12;
const PER_IP_PER_MIN = 8;
const calls = [];
const ipCalls = new Map();
const cache = new Map();
const cooldown = new Map(); // model -> time until which it is skipped (after 429 / 404)

export function allowCall(ip) {
  const now = Date.now();
  while (calls.length && now - calls[0] > WINDOW_MS) calls.shift();
  const list = (ipCalls.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (calls.length >= GLOBAL_PER_MIN || list.length >= PER_IP_PER_MIN) return false;
  calls.push(now);
  list.push(now);
  ipCalls.set(ip, list);
  return true;
}

export const getCached = (k) => cache.get(k);
export function setCached(k, v) {
  if (cache.size > 300) cache.delete(cache.keys().next().value);
  cache.set(k, v);
}

export const hasKey = () => Boolean(KEY);

async function callModel(model, { system, prompt, json, maxTokens, timeoutMs, thinking }) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const generationConfig = { temperature: 0.3, maxOutputTokens: maxTokens, ...(json ? { responseMimeType: "application/json" } : {}) };
    if (thinking) generationConfig.thinkingConfig = { thinkingLevel: "low" };
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": KEY },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig }),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      const err = new Error("http-" + res.status);
      err.status = res.status;
      throw err;
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.filter((x) => !x.thought).map((x) => x.text || "").join("").trim();
    if (!text) throw new Error("empty");
    return text;
  } finally {
    clearTimeout(timer);
  }
}

// Try each model in order; skip ones that recently failed hard. Total time stays under ~20s.
export async function gemini({ system, prompt, json = false, maxTokens = 1024, timeoutMs = 7000 }) {
  if (!KEY) throw new Error("no-key");
  const started = Date.now();
  const errors = [];
  for (const model of MODELS) {
    if ((cooldown.get(model) || 0) > Date.now()) continue;
    if (Date.now() - started > 18000) break;
    for (const thinking of [true, false]) {
      try {
        const text = await callModel(model, { system, prompt, json, maxTokens, timeoutMs, thinking });
        return { text, model };
      } catch (e) {
        errors.push(`${model}${thinking ? "+t" : ""}:${e.message}`);
        if (e.status === 400 && thinking) continue; // config not supported: retry plain
        if (e.status === 404 || e.status === 403) cooldown.set(model, Date.now() + 10 * 60_000);
        if (e.status === 429) cooldown.set(model, Date.now() + 60_000);
        break;
      }
    }
  }
  throw new Error(errors.join(" | ") || "all-models-failed");
}

// ---- number guard: every number the AI writes must exist in the facts we gave it ----
const DEVA = "०१२३४५६७८९";
const toAscii = (s) => s.replace(/[०-९]/g, (d) => String(DEVA.indexOf(d)));
const numbersIn = (s) =>
  (toAscii(String(s)).match(/\d[\d,]*(?:\.\d+)?/g) || []).map((x) => parseFloat(x.replace(/,/g, ""))).filter((n) => !Number.isNaN(n));

export function allowedNumbers(facts) {
  const set = new Set();
  const walk = (v) => {
    if (typeof v === "number") {
      set.add(Math.round(v * 100) / 100);
      set.add(Math.round(v));
      if (Math.abs(v) < 1) { set.add(Math.round(v * 1000) / 10); set.add(Math.round(v * 100)); }
    } else if (typeof v === "string") numbersIn(v).forEach((n) => set.add(n));
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(facts);
  return set;
}

// Rupee amounts and percentages must match the facts exactly. Plain small counts
// ("2 months", "the last 6 months") are allowed, since they carry no money claim.
export function numbersCheck(text, allowed) {
  const t = toAscii(String(text));
  const bad = [];
  const re = /(₹|rs\.?\s*)?(\d[\d,]*(?:\.\d+)?)\s*(%|percent|प्रतिशत)?/gi;
  let m;
  while ((m = re.exec(t))) {
    const n = parseFloat(m[2].replace(/,/g, ""));
    if (Number.isNaN(n) || n === 0) continue;
    const money = Boolean(m[1]) || n >= 100;
    const percent = Boolean(m[3]);
    if (!money && !percent && Number.isInteger(n) && n <= 36) continue;
    let ok = false;
    for (const a of allowed) if (Math.abs(a - n) <= Math.max(1, Math.abs(a) * 0.0005)) { ok = true; break; }
    if (!ok) bad.push(n);
  }
  return { ok: bad.length === 0, bad };
}

export const clientIp = (req) => (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
