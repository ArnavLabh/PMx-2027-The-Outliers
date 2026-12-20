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

export function parseGoalRules(text, now = new Date()) {
  const t = String(text || "");
  const cat = CATEGORY.find((c) => c.re.test(t));
  let price = null;
  const lakh = t.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|l\b|लाख)/i);
  const k = t.match(/(\d+(?:\.\d+)?)\s*(?:k\b|thousand|हज़ार|हजार)/i);
  const rs = t.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)/i);
  if (lakh) price = parseFloat(lakh[1]) * 100000;
  else if (k) price = parseFloat(k[1]) * 1000;
  else if (rs) price = parseFloat(rs[1].replace(/,/g, ""));
  const months = monthsFromText(t, now);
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
  if (Number.isFinite(g.inflation) && g.inflation >= -0.1 && g.inflation <= 0.15) out.inflation = Math.round(g.inflation * 1000) / 1000;
  return out;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const HI_MONTHS = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];

// Months from today until the date the user describes: "2 years", "18 months", "next year",
// "by December 2027", "Diwali 2028", "agle saal". Returns null when no timing is given.
export function monthsFromText(t, now = new Date()) {
  const s = String(t || "").toLowerCase();
  const y = s.match(/(\d+(?:\.\d+)?)\s*(?:years?|yrs?|saal|साल)/);
  const m = s.match(/(\d+)\s*(?:months?|mos?|mahine|महीने|महीना)/);
  if (y) return Math.round(parseFloat(y[1]) * 12);
  if (m) return parseInt(m[1], 10);
  if (/\b(a|one|ek)\s+(year|saal)\b|एक साल/.test(s)) return 12;
  if (/next year|agle saal|अगले साल/.test(s)) return 12;
  if (/(half|six months?|6 months?)\b|छह महीने/.test(s)) return 6;
  const cur = now.getFullYear() * 12 + now.getMonth();
  const yr = s.match(/\b(20[2-4]\d)\b/);
  const FULL = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  let mi = FULL.findIndex((full, k) => new RegExp("\\b(" + full + "|" + MONTHS[k] + (k === 8 ? "|sept" : "") + ")\\b").test(s));
  if (mi === 4 && !yr) mi = -1; // "may" without a year is usually the verb
  if (mi < 0) mi = HI_MONTHS.findIndex((mm) => s.includes(mm));
  if (/diwali|दिवाली|दीवाली/.test(s)) mi = 9; // late October to November
  if (mi >= 0) {
    let year = yr ? parseInt(yr[1], 10) : now.getFullYear();
    let diff = year * 12 + mi - cur;
    if (!yr && diff <= 0) diff += 12;
    return diff > 0 ? diff : null;
  }
  if (yr) {
    const diff = parseInt(yr[1], 10) * 12 + 11 - cur; // "in 2028" = by end of that year
    return diff > 0 ? diff : null;
  }
  return null;
}
