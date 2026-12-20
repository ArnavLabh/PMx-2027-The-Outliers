import { NextResponse } from "next/server";
import { gemini, allowCall, clientIp, getCached, setCached, hasKey, allowedNumbers, numbersCheck } from "@/lib/server/ai";

export const maxDuration = 30;

const SYSTEM = (lang) => `You explain one change in a young earner's savings plan inside an investing app.
Write ${lang === "hi" ? "in simple Hindi (Devanagari script, Western digits 0-9)" : "in plain, warm English"}, 2 or 3 short sentences, under 60 words.
Explain WHY the suggested step makes sense for reaching the goal on time.
Rules: use only numbers that appear in the facts; do not invent returns, prices or dates; do not name any fund, stock or company;
do not promise returns; do not tell the user to take more risk; no emojis; no greeting.`;

export async function POST(req) {
  const { facts = {}, lang = "en", fallback = "" } = await req.json().catch(() => ({}));
  const L = lang === "hi" ? "hi" : "en";
  const key = "explain:" + L + ":" + JSON.stringify(facts);
  const hit = getCached(key);
  if (hit) return NextResponse.json(hit);
  if (!hasKey() || !allowCall(clientIp(req))) {
    return NextResponse.json({ text: fallback, source: "template", note: hasKey() ? "rate-limited" : "no-key" });
  }
  try {
    const { text, model } = await gemini({ system: SYSTEM(L), prompt: "Facts:\n" + JSON.stringify(facts, null, 1), maxTokens: 800 });
    const check = numbersCheck(text, allowedNumbers(facts));
    if (!check.ok) return NextResponse.json({ text: fallback, source: "template", note: "blocked-numbers", bad: check.bad });
    const out = { text, source: "ai", model };
    setCached(key, out);
    return NextResponse.json(out);
  } catch (e) {
    return NextResponse.json({ text: fallback, source: "template", note: String(e.message || e) });
  }
}
