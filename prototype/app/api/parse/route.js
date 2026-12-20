import { NextResponse } from "next/server";
import { gemini, allowCall, clientIp, getCached, setCached, hasKey } from "@/lib/server/ai";
import { parseGoalRules, cleanGoal } from "@/lib/parseGoal";

const SYSTEM = `You read a young Indian earner's savings goal written in everyday English or Hindi.
Return JSON only: {"item": short noun in English, "priceToday": number in rupees or null, "months": whole months until purchase or null,
"inflation": typical yearly price rise for that kind of item in India as a decimal between 0.02 and 0.10}.
"1.2 lakh" = 120000. "2 years" = 24. Never invent a price or date the user did not give: use null.`;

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
    const raw = await gemini({ system: SYSTEM, prompt: input, json: true, maxTokens: 120 });
    const g = JSON.parse(raw);
    const goal = { ...cleanGoal(g, rules), source: "ai" };
    // never let the AI invent a number the user didn't type
    if (rules.priceToday == null && goal.priceToday != null) goal.priceToday = null;
    if (rules.months == null && goal.months != null && !/year|month|साल|महीन/i.test(input)) goal.months = null;
    const out = { goal, source: "ai" };
    setCached(key, out);
    return NextResponse.json(out);
  } catch (e) {
    return NextResponse.json({ goal: rules, source: "rules", note: String(e.message || e) });
  }
}
