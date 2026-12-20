// Rule-based goal reader: the fallback when the AI is unavailable, and a sanity check on its answer.
const CATEGORY = [
  { re: /\b(bike|motorcycle|motorbike|scooter|scooty|activa|splendor|pulsar|bullet)\b|बाइक|स्कूटर/i, item: "Bike", inflation: 0.05 },
  { re: /\b(laptop|macbook|computer|pc)\b|लैपटॉप/i, item: "Laptop", inflation: 0.03 },
  { re: /\b(phone|iphone|mobile|smartphone)\b|फ़ोन|फोन|मोबाइल/i, item: "Phone", inflation: 0.03 },
  { re: /\b(camera|dslr|lens)\b|कैमरा/i, item: "Camera", inflation: 0.04 },
  { re: /\b(course|certification|mba|degree|exam|coaching)\b|कोर्स/i, item: "Course", inflation: 0.08 },
  { re: /\b(trip|travel|holiday|vacation|goa|manali|europe|ladakh)\b|यात्रा|ट्रिप/i, item: "Trip", inflation: 0.06 },
  { re: /\b(wedding|shaadi|marriage)\b|शादी/i, item: "Wedding share", inflation: 0.07 },
  { re: /\b(deposit|rent|flat|house)\b|किराया|फ्लैट/i, item: "Rent deposit", inflation: 0.06 },
];

export const INFLATION_NOTE = "Team estimate by category; edit if you know better.";

export function parseGoalRules(text) {
  const t = String(text || "");
  const cat = CATEGORY.find((c) => c.re.test(t));
  let price = null;
  const lakh = t.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|l\b|लाख)/i);
  const k = t.match(/(\d+(?:\.\d+)?)\s*(?:k\b|thousand|हज़ार|हजार)/i);
  const rs = t.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)/i);
  if (lakh) price = parseFloat(lakh[1]) * 100000;
  else if (k) price = parseFloat(k[1]) * 1000;
  else if (rs) price = parseFloat(rs[1].replace(/,/g, ""));
  let months = null;
  const y = t.match(/(\d+(?:\.\d+)?)\s*(?:years?|yrs?|साल)/i);
  const m = t.match(/(\d+)\s*(?:months?|mos?|महीने|महीना)/i);
  if (y) months = Math.round(parseFloat(y[1]) * 12);
  else if (m) months = parseInt(m[1], 10);
  return {
    item: cat ? cat.item : "Goal",
    priceToday: price,
    months,
    inflation: cat ? cat.inflation : 0.05,
    source: "rules",
  };
}

export function cleanGoal(g, fallback) {
  const out = { ...fallback };
  if (g.item && typeof g.item === "string") out.item = g.item.slice(0, 40);
  if (Number.isFinite(g.priceToday) && g.priceToday >= 1000 && g.priceToday <= 5e7) out.priceToday = Math.round(g.priceToday);
  if (Number.isFinite(g.months) && g.months >= 6 && g.months <= 36) out.months = Math.round(g.months);
  if (Number.isFinite(g.inflation) && g.inflation >= 0 && g.inflation <= 0.15) out.inflation = Math.round(g.inflation * 1000) / 1000;
  return out;
}
