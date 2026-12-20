// Guardrailed answers used when the AI is unavailable, and the intent check run before the AI.
import { inr } from "./format.js";

export function askIntent(q) {
  const t = String(q || "").toLowerCase();
  if (/(f&o|futures|options?\b|intraday|crypto|tip|which stock|which share|multibagger)/.test(t)) return "tips";
  if (/(all in|everything|100%|sab kuch|सारा|पूरा).*(equity|stock|share|market|शेयर)|move.*equity|equity.*more/.test(t)) return "allEquity";
  if (/(earlier|sooner|now|emi|loan|abhi|अभी|लोन|ईएमआई)/.test(t)) return "earlier";
  if (/(safe|lose|fall|crash|risk|डर|नुकसान|गिर)/.test(t)) return "safety";
  return "general";
}

export function askFallback(intent, c, lang = "en") {
  const H = lang === "hi";
  switch (intent) {
    case "tips":
      return H ? `हम किसी शेयर, F&O या क्रिप्टो की टिप नहीं देते। आपका प्लान सिर्फ बचत, डेट और इक्विटी के बीच बँटवारा तय करता है, ताकि ${c.item || "लक्ष्य"} समय पर पूरा हो।`
        : `We don't give stock, F&O or crypto tips. Your plan only decides the split between savings, debt and equity, so your ${String(c.item || "goal").toLowerCase()} arrives on time.`;
    case "allEquity":
      if (c.friendGap <= 0) {
        return H ? `सारा पैसा इक्विटी में डालने पर अगर महीना ${c.dipMonth} पर बाज़ार 15% गिरा, तब भी आप ${inr(c.friendDipEnd)} पर रहेंगे, पर कुशन बहुत कम होगा। डेट फंड में ${inr(c.safeC)} महीना बिना बाज़ार जोखिम के वहीं पहुँचाता है।`
          : `If everything goes into equity and markets fall 15% at month ${c.dipMonth}, you'd still end at ${inr(c.friendDipEnd)}, but with almost no cushion. ${inr(c.safeC)} a month in a debt fund gets you there with no market risk at all.`;
      }
      return H ? `सारा पैसा इक्विटी में डालने पर अगर महीना ${c.dipMonth} पर बाज़ार 15% गिरा, तो आप ${inr(c.friendDipEnd)} पर रहेंगे, ${inr(c.friendGap)} कम। डेट फंड में ${inr(c.safeC)} महीना ज़्यादा पक्का रास्ता है।`
        : `If everything goes into equity and markets fall 15% at month ${c.dipMonth}, you'd end at ${inr(c.friendDipEnd)}, ${inr(c.friendGap)} short. ${inr(c.safeC)} a month in a debt fund is the surer route.`;
    case "earlier":
      return H ? `अभी लोन पर लेने से EMI करीब ${inr(c.emiMid)} महीना होगी (17% पर) और कुल ${inr(c.emiExtraMid)} ज़्यादा लगेंगे। बचत से ${c.item || "लक्ष्य"} ${c.months} महीने में पूरा होगा। फ़ैसला आपका है; दोनों रास्ते आपके सामने हैं।`
        : `Buying now on a loan means an EMI of about ${inr(c.emiMid)} a month at 17%, and ${inr(c.emiExtraMid)} more in total. Saving gets you the ${String(c.item || "goal").toLowerCase()} in ${c.months} months. It's your call; both routes are on the table.`;
    case "safety":
      return H ? `आपके सेफ प्लान में सारा पैसा डेट फंड में है, इसलिए शेयर बाज़ार गिरने से ${c.item || "लक्ष्य"} का पैसा नहीं घटता। बैलेंस्ड प्लान में भी आखिरी छह महीनों में इक्विटी 0% रहती है।`
        : `On the Safe plan every rupee is in a debt fund, so a market fall doesn't touch your ${String(c.item || "goal").toLowerCase()} money. Even the Balanced plan holds 0% equity in the last six months.`;
    default:
      return H ? `आपका लक्ष्य ${inr(c.target)} है और प्लान ${inr(c.monthly)} महीना बचाने का है। किसी भी बदलाव पर हम पहले बताएँगे और आपकी मंज़ूरी लेंगे।`
        : `Your target is ${inr(c.target)} and the plan saves ${inr(c.monthly)} a month. If anything changes, we'll tell you first and ask before any money moves.`;
  }
}
