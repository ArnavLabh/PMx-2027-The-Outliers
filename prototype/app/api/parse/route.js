import { NextResponse } from "next/server";
import { gemini, allowCall, clientIp, getCached, setCached, hasKey } from "@/lib/server/ai";
import { parseGoalRules, cleanGoal } from "@/lib/parseGoal";

export const maxDuration = 30;

const SYSTEM = (today) => `You read a young Indian earner's savings goal written in everyday English, Hindi or Hinglish. Today is ${today}.
Return JSON only: {"item": short noun in English with a capital first letter, "priceToday": number in rupees or null,
"months": whole months from today until they want to buy, or null, "inflation": typical yearly price rise for that kind of item in India as a decimal between 0.02 and 0.10}.
"1.2 lakh" = 120000, "70k" = 70000, "next year" = 12, "December 2027" counts months from today.
Never invent a price or a date the user did not give: use null.`;

export async function POST(req) {
  const { text = "" } = await req.json().catch(() => ({}));
  const input = String(text).slice(0, 300);
  const rules = parseGoalRules(input);
  const key = "parse:" + input.toLowerCase();
  const hit = getCached(key);
  if (hit) return NextResponse.json(hit);
  if (!hasKey() || !allowCall(clientIp(req))) {
    return NextResponse.json({ goal: rules, source: "rules", note: hasKey() ? "rate-limited" : "no-key" });
  }
  try {
    const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
    const { text: raw, model } = await gemini({ system: SYSTEM(today), prompt: input, json: true, maxTokens: 600 });
    const g = JSON.parse(raw.replace(/^```(json)?|```$/g, "").trim());
    const ai = cleanGoal(g, { item: null, priceToday: null, months: null, inflation: null });
    const hasDigits = /\d|lakh|lac|हज़ार|लाख|thousand/i.test(input);
    const goal = {
      item: ai.item || rules.item,
      priceToday: rules.priceToday ?? (hasDigits ? ai.priceToday : null),
      months: rules.months ?? ai.months,
      inflation: rules.item !== "Goal" ? rules.inflation : ai.inflation ?? rules.inflation,
      source: "ai",
    };
    const out = { goal, source: "ai", model };
    setCached(key, out);
    return NextResponse.json(out);
  } catch (e) {
    return NextResponse.json({ goal: rules, source: "rules", note: String(e.message || e) });
  }
}
