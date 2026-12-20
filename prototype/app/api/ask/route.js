import { NextResponse } from "next/server";
import { gemini, allowCall, clientIp, getCached, setCached, hasKey, allowedNumbers, numbersCheck } from "@/lib/server/ai";
import { askIntent, askFallback } from "@/lib/askRules";

export const maxDuration = 30;

const SYSTEM = (lang) => `You are the assistant inside "Groww Goals", a goal-saving feature in an Indian investing app (a concept prototype).
Answer ${lang === "hi" ? "in simple Hindi (Devanagari, Western digits 0-9)" : "in plain English"}, at most 3 sentences, under 70 words.
You give general guidance about the user's own goal plan only. Rules:
- Use only numbers present in the context. Never invent returns, prices or dates.
- Never recommend a specific fund, stock, F&O, crypto or company. Asset classes only: savings account, debt fund, equity.
- Never promise returns. Never push the user toward more risk than their plan allows.
- If asked to put everything in equity, explain the goal impact using the context numbers and point to the plan.
- If the question is unrelated to their goal or money, say you can only help with their goal plan.
- The user decides; nothing moves without their approval. No emojis.`;

export async function POST(req) {
  const { question = "", context = {}, lang = "en" } = await req.json().catch(() => ({}));
  const L = lang === "hi" ? "hi" : "en";
  const q = String(question).slice(0, 280);
  const intent = askIntent(q);
  const fallback = askFallback(intent, context, L);
  if (!q.trim()) return NextResponse.json({ text: fallback, source: "template", intent });
  // tips are refused by rule, before any AI call
  if (intent === "tips") return NextResponse.json({ text: fallback, source: "guardrail", intent });
  const key = "ask:" + L + ":" + q.toLowerCase() + JSON.stringify(context);
  const hit = getCached(key);
  if (hit) return NextResponse.json(hit);
  if (!hasKey() || !allowCall(clientIp(req))) {
    return NextResponse.json({ text: fallback, source: "template", intent, note: hasKey() ? "rate-limited" : "no-key" });
  }
  try {
    const { text, model } = await gemini({ system: SYSTEM(L), prompt: `Context: ${JSON.stringify(context)}\nQuestion: ${q}`, maxTokens: 800 });
    const check = numbersCheck(text, allowedNumbers({ context, fallback }));
    if (!check.ok) return NextResponse.json({ text: fallback, source: "template", intent, note: "blocked-numbers", bad: check.bad });
    const out = { text, source: "ai", intent, model };
    setCached(key, out);
    return NextResponse.json(out);
  } catch (e) {
    return NextResponse.json({ text: fallback, source: "template", intent, note: String(e.message || e) });
  }
}
