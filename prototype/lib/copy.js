// Plain-language card copy (English + Hindi). Every number comes from the engine result.
import { inr, pct } from "./format.js";

export const UI = {
  en: {
    happened: "What happened", means: "What it means for your goal", suggest: "We suggest", tradeoff: "The trade-off",
    approve: "Approve", notNow: "Not now", why: "Why?", ok: "Got it", ai: "Written by AI · numbers checked against the engine",
    template: "Standard explanation", aiOff: "AI is resting (free-tier limit). Showing the standard explanation.",
  },
  hi: {
    happened: "क्या हुआ", means: "आपके लक्ष्य पर असर", suggest: "हमारा सुझाव", tradeoff: "किस कीमत पर",
    approve: "मंज़ूर करें", notNow: "अभी नहीं", why: "क्यों?", ok: "ठीक है", ai: "AI ने लिखा · आंकड़े इंजन से मिलाए गए",
    template: "सामान्य व्याख्या", aiOff: "AI अभी उपलब्ध नहीं (फ्री लिमिट)। सामान्य व्याख्या दिखा रहे हैं।",
  },
};

export const MOMENT_META = {
  rally: { en: "Markets rise 25%", hi: "बाज़ार 25% ऊपर", when: 12 },
  dip: { en: "Markets fall 15%", hi: "बाज़ार 15% नीचे", when: 18 },
  inflation: { en: "Bike price jumps 10%", hi: "बाइक 10% महंगी", when: 12 },
  rateCut: { en: "RBI cuts rates", hi: "RBI ने दरें घटाईं", when: 6 },
  gst: { en: "GST cut on bikes", hi: "बाइक पर GST घटा", when: 9 },
  jobLoss: { en: "Two months without pay", hi: "दो महीने आय नहीं", when: 13 },
  raise: { en: "A 20% raise", hi: "तनख्वाह 20% बढ़ी", when: 12 },
};

export function momentCopy(r, p, lang = "en") {
  const H = lang === "hi";
  const T = inr(r.target), C = inr(r.C), C2 = inr(r.after.C2);
  const gap = inr(Math.max(0, r.before.gap)), ahead = inr(Math.max(0, -r.before.gap));
  const diff = inr(r.after.C2 - r.C);
  const out = { approveLabel: H ? UI.hi.approve : UI.en.approve, needsApproval: true, newMonthly: r.after.C2 };
  const none = (en, hi) => Object.assign(out, { needsApproval: false, suggest: H ? hi : en, tradeoff: "" });

  switch (r.key) {
    case "rally": {
      out.kicker = H ? "महीना 12 · शेयर बाज़ार 25% ऊपर" : "Month 12 · Equity rose 25%";
      if (r.action === "lock") {
        const m12 = inr(r.facts.balAtCheck), keep = inr(r.keepEnd);
        out.means = H ? `आपके पास अब ${m12} हैं, इतना कि अब से सारा पैसा डेट फंड में रहे तब भी आप ${T} तक पहुँच जाएँगे।`
          : `You now have ${m12}. That is enough to reach ${T} even if every rupee sits in a debt fund from here.`;
        out.suggest = H ? `लक्ष्य लॉक करें: महीना 13 से सारा पैसा डेट फंड में। मासिक बचत ${C2} कर सकते हैं, या ${C} रखें और ${keep} पर पूरा करें।`
          : `Lock it in: move everything to the debt fund from month 13. You can lower your monthly to ${C2}, or keep ${C} and finish at ${keep}.`;
        out.tradeoff = H ? "आगे की इक्विटी कमाई छोड़नी होगी, पर खरीद से पहले गिरावट का जोखिम खत्म हो जाएगा।"
          : "You give up further equity gains, and you remove the risk of a fall before you buy.";
        out.approveLabel = H ? "लक्ष्य लॉक करें" : "Lock my goal";
        out.why = H ? "दो साल का लक्ष्य खराब साल का इंतज़ार नहीं कर सकता। जब मौजूदा बैलेंस और सुरक्षित बचत से लक्ष्य पूरा हो रहा हो, तो इक्विटी सिर्फ जोखिम बढ़ाती है।"
          : "A two-year goal can't wait out a bad year. Once your balance plus safe saving reaches the target, more equity only adds risk.";
      } else {
        out.means = H ? "आपके प्लान में कोई इक्विटी नहीं है, इसलिए इस तेज़ी से आपके आंकड़े नहीं बदलते।" : "Your plan holds no equity, so the rally doesn't change your numbers.";
        none(`Nothing to do. You're still on track for ${T}.`, `कुछ करने की ज़रूरत नहीं। आप ${T} के रास्ते पर हैं।`);
        out.why = H ? "सेफ प्लान बाज़ार से अलग रहता है, इसलिए उतार-चढ़ाव से लक्ष्य नहीं बदलता।" : "The Safe plan stays out of the market, so swings don't move your goal.";
      }
      break;
    }
    case "dip": {
      out.kicker = H ? "महीना 18 · शेयर बाज़ार 15% नीचे" : "Month 18 · Equity fell 15%";
      if (r.action === "no-effect") {
        out.means = H ? "आपके प्लान में कोई इक्विटी नहीं है, इसलिए गिरावट से बाइक का पैसा नहीं घटता।" : "Your plan holds no equity, so the fall doesn't touch your bike money.";
        none(`Nothing to do. You're still on track for ${T}.`, `कुछ करने की ज़रूरत नहीं। आप ${T} के रास्ते पर हैं।`);
        out.why = H ? "सेफ प्लान बाज़ार से अलग रहता है, इसलिए उतार-चढ़ाव से लक्ष्य नहीं बदलता।" : "The Safe plan stays out of the market, so swings don't move your goal.";
        break;
      }
      const share = pct(r.facts.equityShare, 0), loss = inr(r.facts.loss), gp = pct(r.before.gapPct);
      out.means = H ? `आपका सिर्फ ${share} पैसा इक्विटी में था, इसलिए नुकसान ${loss} रहा। अब आप ${gap} पीछे हैं (लक्ष्य का ${gp})।`
        : `Only ${share} of your money was in equity, so the fall cost ${loss}. You're now ${gap} short (${gp} of the target).`;
      if (r.action === "hold") {
        none("Hold. The plan moves the rest to the debt fund this month anyway. No top-up: this is inside the 2% we treat as noise.",
          "रुके रहें। प्लान इसी महीने बाकी पैसा डेट फंड में ले जा रहा है। अतिरिक्त बचत नहीं चाहिए: यह 2% की सीमा के अंदर है।");
        out.tradeoff = H ? "अभी बेचने से नुकसान वापस नहीं आएगा, और रिकवरी का इंतज़ार खरीद से छह महीने पहले बड़ा जोखिम है।"
          : "Selling now won't recover the loss, and waiting for a rebound is a bigger risk six months before you buy.";
      } else {
        out.suggest = H ? `महीना 19 से मासिक बचत ${C2} करें।` : `Raise your monthly to ${C2} from month 19.`;
        out.tradeoff = H ? `हर महीने ${diff} ज़्यादा।` : `${diff} more a month.`;
      }
      out.why = H ? "छह महीने बचे हों तो प्लान पहले से इक्विटी से बाहर निकल रहा होता है। कमी इतनी छोटी है कि आपसे और पैसा माँगना बेवजह होगा।"
        : "With six months left the plan is already leaving equity. The gap is small enough that asking you for more would be noise.";
      break;
    }
    case "inflation": {
      const nt = inr(r.facts.newTarget);
      out.kicker = H ? "महीना 12 · इस साल बाइक 10% महंगी" : "Month 12 · The bike got 10% dearer this year";
      out.means = H ? `बाइक अब ${nt} की पड़ेगी। ${C} महीने पर आप ${gap} पीछे रह जाएँगे।` : `The bike will now cost ${nt}. On ${C} a month you'd be ${gap} short.`;
      if (r.action === "ask") {
        out.suggest = H ? `महीना 13 से मासिक बचत ${C2} करें।` : `Raise your monthly to ${C2} from month 13.`;
        out.tradeoff = H ? `हर महीने ${diff} ज़्यादा। या तारीख आगे बढ़ाएँ, या सस्ता मॉडल चुनें।` : `${diff} more a month. Or move the date, or pick a cheaper model.`;
      } else none("Your cushion covers it. No change needed.", "आपका कुशन इसे संभाल लेता है। कोई बदलाव नहीं चाहिए।");
      out.why = H ? "लक्ष्य बाइक है, कोई तय रकम नहीं। कीमत बदले तो प्लान भी बदलता है, और सबसे सस्ता पक्का उपाय थोड़ा ज़्यादा बचाना है।"
        : "The goal is the bike, not a fixed number. When its price moves, the plan moves too, and saving a little more is the cheapest sure fix.";
      break;
    }
    case "rateCut": {
      out.kicker = H ? "महीना 6 · RBI ने रेपो रेट 0.5% घटाया" : "Month 6 · RBI cut the repo rate by 0.5 pp";
      if (r.action === "hold") {
        out.means = H ? `डेट फंड का अनुमानित रिटर्न 7% से 6.5% हुआ। फिर भी आप लक्ष्य से ${ahead} आगे रहेंगे।`
          : `Your debt fund's expected return slips from 7% to 6.5%. You'd still finish ${ahead} ahead of the target.`;
        none("Hold. Nothing needs to change.", "रुके रहें। कुछ बदलने की ज़रूरत नहीं।");
        out.tradeoff = H ? "आपकी मासिक बचत ऊपर की ओर राउंड की गई थी; वही कुशन यह फर्क ढक लेता है।" : "Your monthly was rounded up when we set it; that cushion absorbs the difference.";
      } else {
        out.means = H ? `डेट फंड का अनुमानित रिटर्न 7% से 6.5% हुआ। आप ${gap} पीछे रहेंगे।` : `Your debt fund's expected return slips from 7% to 6.5%. You'd be ${gap} short.`;
        out.suggest = H ? `महीना 7 से मासिक बचत ${C2} करें।` : `Raise your monthly to ${C2} from month 7.`;
        out.tradeoff = H ? `हर महीने ${diff} ज़्यादा।` : `${diff} more a month.`;
      }
      out.why = H ? "कम ब्याज दर से डेट फंड का रिटर्न थोड़ा घटता है। राउंडिंग का कुशन यह अंतर संभाल लेता है।"
        : "A lower rate trims your debt fund's return a little. The rounding cushion in your monthly covers it.";
      break;
    }
    case "gst": {
      const nt = inr(r.facts.newTarget), saving = inr(r.facts.oldTarget - r.facts.newTarget), keepAhead = inr(r.keepEnd - r.facts.newTarget);
      out.kicker = H ? "महीना 9 · बाइक पर GST घटा, कीमत 10% कम" : "Month 9 · GST cut on bikes, price down 10%";
      out.means = H ? `बाइक अब ${nt} की पड़ेगी, ${saving} कम।` : `The bike will now cost ${nt}, ${saving} less.`;
      out.suggest = H ? `जोखिम हटाएँ: महीना 10 से सारा पैसा डेट फंड में। मासिक बचत ${C2} कर सकते हैं।`
        : `Take the risk off: move everything to the debt fund from month 10. You can lower your monthly to ${C2}.`;
      out.tradeoff = H ? `या ${C} रखें और लक्ष्य से ${keepAhead} ज़्यादा के साथ पूरा करें।` : `Or keep ${C} and finish ${keepAhead} ahead of the target.`;
      out.approveLabel = H ? "सुरक्षित करें" : "Make it safe";
      out.why = H ? "लक्ष्य सस्ता हो गया, तो बाज़ार का जोखिम रखने की कोई वजह नहीं। पहले सुरक्षा, फिर कम मासिक बचत।"
        : "The goal got cheaper, so there's no reason to keep any market risk. Safety first, then a lower monthly.";
      break;
    }
    case "jobLoss": {
      const left = p.months - 14;
      out.kicker = H ? "महीने 13–14 · दो महीने आय नहीं" : "Months 13–14 · Two months without pay";
      out.means = H ? `दो किश्तें छूटने पर आप ${gap} पीछे रह जाएँगे।` : `If two contributions are skipped, you'd be ${gap} short.`;
      if (r.action === "ask") {
        out.suggest = H ? `दो महीने रुकें, फिर महीना 15 से ${C2} बचाएँ।` : `Pause for two months, then save ${C2} a month from month 15.`;
        out.tradeoff = H ? `${left} महीने तक हर महीने ${diff} ज़्यादा। या तारीख आगे बढ़ाएँ।` : `${diff} more a month for ${left} months. Or move the date.`;
        out.approveLabel = H ? "रोकें, फिर पूरा करें" : "Pause, then catch up";
      } else none("Pause. Your cushion covers it.", "रुकें। कुशन इसे संभाल लेता है।");
      out.why = H ? "रोज़ के खर्च आपका इमरजेंसी फंड संभालता है; लक्ष्य रुक सकता है। छूटी रकम बाकी महीनों में बाँटने से तारीख नहीं बदलती।"
        : "Your emergency fund covers living costs; the goal can pause. Spreading the missed amount over the remaining months keeps the date.";
      break;
    }
    case "raise": {
      const inc = inr(p.income * 1.2), ah = inr(Math.max(0, -r.after.gap));
      out.kicker = H ? "महीना 12 · तनख्वाह 20% बढ़ी" : "Month 12 · You got a 20% raise";
      out.means = H ? `आपकी आय अब ${inc} महीना है।` : `Your income is now ${inc} a month.`;
      out.suggest = H ? `बढ़ोतरी का एक चौथाई लक्ष्य में डालें: महीना 13 से ${C2} बचाएँ।` : `Put a quarter of the raise to the goal: save ${C2} a month from month 13.`;
      out.tradeoff = H ? `आप ${ah} आगे रहेंगे, अगले लक्ष्य की शुरुआत। न करें तब भी आप सही रास्ते पर हैं।` : `You'd finish ${ah} ahead, a head start on your next goal. Skip it and you're still on track.`;
      out.approveLabel = H ? `${C2} करें` : `Save ${C2}`;
      out.why = H ? "तनख्वाह बढ़ते ही बचत बढ़ाना सबसे आसान है, क्योंकि उस पैसे को खर्च करने की आदत अभी नहीं बनी।"
        : "A raise is the easiest moment to save more, before the new money turns into new spending.";
      break;
    }
  }
  return out;
}

// Facts handed to the AI for a "why" explanation. The AI may only use these numbers.
export function momentFacts(r, p, copy) {
  return {
    event: copy.kicker, goal: p.item, target: Math.round(r.target), monthlyNow: r.C, newMonthly: r.after.C2,
    shortIfNothingChanges: Math.round(Math.max(0, r.before.gap)), aheadIfNothingChanges: Math.round(Math.max(0, -r.before.gap)),
    action: r.action, suggestion: copy.suggest, tradeoff: copy.tradeoff,
    ...Object.fromEntries(Object.entries(r.facts || {}).map(([k, v]) => [k, typeof v === "number" ? Math.round(v * 1000) / 1000 : v])),
  };
}
