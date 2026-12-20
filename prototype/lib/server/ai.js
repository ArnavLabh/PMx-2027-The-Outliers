// Server-only helpers: Gemini call, number validator, rate limit, cache.
// The API key lives in the GEMINI_API_KEY env var on the server and never reaches the browser.
import "server-only";

const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";
const KEY = process.env.GEMINI_API_KEY || "";

// Free tier is small (about 5 requests a minute per project), so cap globally and cache.
const WINDOW_MS = 60_000;
const GLOBAL_PER_MIN = 4;
const PER_IP_PER_MIN = 6;
const calls = [];
const ipCalls = new Map();
const cache = new Map();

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

export async function gemini({ system, prompt, json = false, maxTokens = 400, timeoutMs = 9000 }) {
  if (!KEY) throw new Error("no-key");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: maxTokens, ...(json ? { responseMimeType: "application/json" } : {}) },
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error("http-" + res.status);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((x) => x.text || "").join("").trim();
    if (!text) throw new Error("empty");
    return text;
  } finally {
    clearTimeout(timer);
  }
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

export function numbersCheck(text, allowed) {
  const bad = numbersIn(text).filter((n) => {
    for (const a of allowed) if (Math.abs(a - n) <= Math.max(1, Math.abs(a) * 0.0005)) return false;
    return true;
  });
  return { ok: bad.length === 0, bad };
}

export const clientIp = (req) => (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
