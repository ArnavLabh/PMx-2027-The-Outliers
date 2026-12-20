// Plain-language card copy (English + Hindi). Every number and month comes from the engine result.
import { inr, pct } from "./format.js";
import { momentMonths } from "./engine.js";

export const UI = {
  en: { suggest: "We suggest", tradeoff: "The trade-off", approve: "Approve", notNow: "Not now", why: "Why?", ok: "Got it" },
  hi: { suggest: "हमारा सुझाव", tradeoff: "किस कीमत पर", approve: "मंज़ूर करें", notNow: "अभी नहीं", why: "क्यों?", ok: "ठीक है" },
};

const lower = (s) => String(s || "goal").trim().toLowerCase();
const cap = (s) => { const t = String(s || "Goal").trim(); return t.charAt(0).toUpperCase() + t.slice(1); };

export function momentLabel(key, item, lang = "en") {
  const I = cap(item);
  const L = {
    rally: { en: "Markets rise 25%", hi: "बाज़ार 25% ऊपर" },
    dip: { en: "Markets fall 15%", hi: "बाज़ार 15% नीचे" },
    inflation: { en: `${I} price jumps 10%`, hi: `${I} की कीमत 10% बढ़ी` },
    rateCut: { en: "RBI cuts rates", hi: "RBI ने दरें घटाईं" },
    gst: { en: `Tax cut on ${lower(item)}`, hi: `${I} पर टैक्स घटा` },
    jobLoss: { en: "Two months without pay", hi: "दो महीने आय नहीं" },
    raise: { en: "A 20% raise", hi: "तनख्वाह 20% बढ़ी" },
  };
  return L[key][lang];
}

export function momentWhen(key, months, lang = "en") {
  const m = momentMonths(months)[key];
  const w = key === "jobLoss" ? `${m}–${m + 1}` : `${m}`;
  return lang === "hi" ? `महीना ${w}` : `Month ${w}`;
}

export function momentCopy(r, p, lang = "en") {
  const H = lang === "hi";
  const I = cap(p.item), i = lower(p.item);
  const T = inr(r.target), C = inr(r.C), C2 = inr(r.after.C2);
  const gap = inr(Math.max(0, r.before.gap)), ahead = inr(Math.max(0, -r.before.gap));
  const diff = inr(r.after.C2 - r.C);
  const w = r.when, from = r.from ?? w + 1, N = r.N;
  const out = { approveLabel: H ? UI.hi.approve : UI.en.approve, needsApproval: true, newMonthly: r.after.C2 };
  const none = (en, hi) => Object.assign(out, { needsApproval: false, suggest: H ? hi : en, tradeoff: "" });
  const safeWhy = H ? "सेफ प्लान बाज़ार से अलग रहता है, इसलिए उतार-चढ़ाव से लक्ष्य नहीं बदलता।" : "The Safe plan stays out of the market, so swings don't move your goal.";

  switch (r.key) {
    case "rally": {
      out.kicker = H ? `महीना ${w} · शेयर बाज़ार 25% ऊपर` : `Month ${w} · Equity is up 25%`;
      if (r.action === "lock") {
        const bal = inr(r.facts.balAtCheck), keep = inr(r.keepEnd);
        out.means = H ? `आपके पास अब ${bal} हैं, इतना कि अब से सारा पैसा डेट फंड में रहे तब भी आप ${T} तक पहुँच जाएँगे।`
          : `You now have ${bal}. That's enough to reach ${T} even if every rupee sits in a debt fund from here.`;
        out.suggest = H ? `लक्ष्य लॉक करें: महीना ${from} से सारा पैसा डेट फंड में। मासिक बचत ${C2} कर सकते हैं, या ${C} रखें और ${keep} पर पूरा करें।`
          : `Lock it in: move everything to the debt fund from month ${from}. You can lower your monthly to ${C2}, or keep ${C} and finish at ${keep}.`;
        out.tradeoff = H ? "आगे की इक्विटी कमाई छोड़नी होगी, पर खरीद से पहले गिरावट का जोखिम खत्म हो जाएगा।" : "You give up further equity gains, and remove the risk of a fall before you buy.";
        out.approveLabel = H ? "लक्ष्य लॉक करें" : "Lock my goal";
        out.why = H ? "कम समय वाला लक्ष्य खराब साल का इंतज़ार नहीं कर सकता। जब बैलेंस और सुरक्षित बचत से लक्ष्य पूरा हो रहा हो, तो इक्विटी सिर्फ जोखिम बढ़ाती है।"
          : "A near-term goal can't wait out a bad year. Once your balance plus safe saving reaches the target, more equity only adds risk.";
      } else if (r.action === "no-effect") {
        out.means = H ? "आपके प्लान में अभी कोई इक्विटी नहीं है, इसलिए इस तेज़ी से आपके आंकड़े नहीं बदलते।" : "Your plan holds no equity right now, so the rally doesn't change your numbers.";
        none(`Nothing to do. You're on track for ${T}.`, `कुछ करने की ज़रूरत नहीं। आप ${T} के रास्ते पर हैं।`);
        out.why = safeWhy;
      } else {
        out.means = H ? "तेज़ी अच्छी है, पर लक्ष्य अभी लॉक करने लायक नहीं हुआ।" : "Good news, but not enough yet to lock the goal.";
        none("Hold. The plan carries on as set.", "रुके रहें। प्लान वैसे ही चलता रहेगा।");
        out.why = H ? "जब तक सुरक्षित बचत से लक्ष्य पक्का न हो, प्लान नहीं बदलता।" : "The plan only locks once safe saving alone can reach the target.";
      }
      break;
    }
    case "dip": {
      out.kicker = H ? `महीना ${w} · शेयर बाज़ार 15% नीचे` : `Month ${w} · Equity fell 15%`;
      if (r.action === "no-effect") {
        out.means = H ? `इस समय आपके प्लान में कोई इक्विटी नहीं है, इसलिए गिरावट से ${I} का पैसा नहीं घटता।` : `Your plan holds no equity at this point, so the fall doesn't touch your ${i} money.`;
        none(`Nothing to do. You're on track for ${T}.`, `कुछ करने की ज़रूरत नहीं। आप ${T} के रास्ते पर हैं।`);
        out.why = safeWhy;
        break;
      }
      const share = pct(r.facts.equityShare, 0), loss = inr(r.facts.loss), gp = pct(r.before.gapPct), left = r.facts.monthsLeft;
      out.means = H ? `आपका सिर्फ ${share} पैसा इक्विटी में था, इसलिए नुकसान ${loss} रहा। अब आप ${gap} पीछे हैं (लक्ष्य का ${gp})।`
        : `Only ${share} of your money was in equity, so the fall cost ${loss}. You're ${gap} short now, ${gp} of the target.`;
      if (r.action === "hold") {
        none(`Hold. With ${left} months to go the plan keeps moving money into the debt fund. No top-up: this is inside the 2% we treat as noise.`,
          `रुके रहें। ${left} महीने बचे हैं, प्लान पैसा डेट फंड में ले जाता रहेगा। अतिरिक्त बचत नहीं चाहिए: यह 2% की सीमा के अंदर है।`);
        out.tradeoff = H ? "अभी बेचने से नुकसान वापस नहीं आएगा, और रिकवरी का इंतज़ार खरीद के इतने पास बड़ा जोखिम है।" : "Selling now won't recover the loss, and waiting for a rebound this close to buying is a bigger risk.";
      } else {
        out.suggest = H ? `महीना ${from} से मासिक बचत ${C2} करें।` : `Raise your monthly to ${C2} from month ${from}.`;
        out.tradeoff = H ? `हर महीने ${diff} ज़्यादा।` : `${diff} more a month.`;
      }
      out.why = H ? "तारीख पास आते ही प्लान इक्विटी से बाहर निकलता है। छोटी कमी के लिए आपसे और पैसा माँगना बेवजह होगा।"
        : "As the date nears the plan is already leaving equity. A small gap isn't worth asking you for more.";
      break;
    }
    case "inflation": {
      const nt = inr(r.facts.newTarget);
      out.kicker = H ? `महीना ${w} · ${I} की कीमत 10% की रफ़्तार से बढ़ी` : w === 12 ? `Month 12 · ${I} got 10% dearer this year` : `Month ${w} · ${I} price rising 10% a year`;
      out.means = H ? `${I} की कीमत अब ${nt} होगी। ${C} महीने पर आप ${gap} पीछे रह जाएँगे।` : `Your ${i} will now cost ${nt}. On ${C} a month you'd be ${gap} short.`;
      if (r.action === "ask") {
        out.suggest = H ? `महीना ${from} से मासिक बचत ${C2} करें।` : `Raise your monthly to ${C2} from month ${from}.`;
        out.tradeoff = H ? `हर महीने ${diff} ज़्यादा। या तारीख आगे बढ़ाएँ, या सस्ता मॉडल चुनें।` : `${diff} more a month. Or move the date, or pick a cheaper model.`;
      } else none("Your cushion covers it. No change needed.", "आपका कुशन इसे संभाल लेता है। कोई बदलाव नहीं चाहिए।");
      out.why = H ? `लक्ष्य ${I} है, कोई तय रकम नहीं। कीमत बदले तो प्लान भी बदलता है, और सबसे सस्ता पक्का उपाय थोड़ा ज़्यादा बचाना है।`
        : `The goal is the ${i}, not a fixed number. When its price moves the plan moves too, and saving a little more is the cheapest sure fix.`;
      break;
    }
    case "rateCut": {
      out.kicker = H ? `महीना ${w} · RBI ने रेपो रेट 0.5% घटाया` : `Month ${w} · RBI cut the repo rate by 0.5 pp`;
      if (r.action === "hold") {
        out.means = H ? `डेट फंड का अनुमानित रिटर्न 7% से 6.5% हुआ। फिर भी आप लक्ष्य से ${ahead} आगे रहेंगे।` : `Your debt fund's expected return slips from 7% to 6.5%. You'd still finish ${ahead} ahead of the target.`;
        none("Hold. Nothing needs to change.", "रुके रहें। कुछ बदलने की ज़रूरत नहीं।");
        out.tradeoff = H ? "आपकी मासिक बचत ऊपर की ओर राउंड की गई थी; वही कुशन यह फर्क ढक लेता है।" : "Your monthly was rounded up when we set it; that cushion absorbs the difference.";
      } else {
        out.means = H ? `डेट फंड का अनुमानित रिटर्न 7% से 6.5% हुआ। आप ${gap} पीछे रहेंगे।` : `Your debt fund's expected return slips from 7% to 6.5%. You'd be ${gap} short.`;
        out.suggest = H ? `महीना ${from} से मासिक बचत ${C2} करें।` : `Raise your monthly to ${C2} from month ${from}.`;
        out.tradeoff = H ? `हर महीने ${diff} ज़्यादा।` : `${diff} more a month.`;
      }
      out.why = H ? "कम ब्याज दर से डेट फंड का रिटर्न थोड़ा घटता है। ज़रूरत हो तभी हम मासिक बचत बदलते हैं।" : "A lower rate trims your debt fund's return a little. We only change your monthly when it actually matters.";
      break;
    }
    case "gst": {
      const nt = inr(r.facts.newTarget), saving = inr(r.facts.oldTarget - r.facts.newTarget), keepAhead = inr(r.keepEnd - r.facts.newTarget);
      out.kicker = H ? `महीना ${w} · ${I} पर टैक्स घटा, कीमत 10% कम` : `Month ${w} · Tax cut on ${i}, price down 10%`;
      out.means = H ? `${I} की कीमत अब ${nt} होगी, ${saving} कम।` : `Your ${i} will now cost ${nt}, ${saving} less.`;
      out.tradeoff = H ? `या ${C} रखें और लक्ष्य से ${keepAhead} ज़्यादा के साथ पूरा करें।` : `Or keep ${C} and finish ${keepAhead} ahead of the target.`;
      if (r.plan === "balanced") {
        out.suggest = H ? `जोखिम हटाएँ: महीना ${from} से सारा पैसा डेट फंड में। मासिक बचत ${C2} कर सकते हैं।`
          : `Take the risk off: move everything to the debt fund from month ${from}. You can lower your monthly to ${C2}.`;
        out.approveLabel = H ? "सुरक्षित करें" : "Make it safe";
        out.why = H ? "लक्ष्य सस्ता हो गया, तो बाज़ार का जोखिम रखने की कोई वजह नहीं। पहले सुरक्षा, फिर कम मासिक बचत।" : "The goal got cheaper, so there's no reason to keep any market risk. Safety first, then a lower monthly.";
      } else {
        out.suggest = H ? `महीना ${from} से मासिक बचत ${C2} करें, फिर भी नई कीमत तक पहुँचेंगे।` : `Lower your monthly to ${C2} from month ${from} and still reach the new price.`;
        out.approveLabel = H ? `${C2} करें` : `Save ${C2}`;
        out.why = H ? "लक्ष्य सस्ता हुआ है, तो उतनी ही तारीख के लिए कम बचत काफ़ी है। बचा पैसा आपके पास रहता है।" : "The goal got cheaper, so less a month still gets you there on the same date. The difference stays with you.";
      }
      break;
    }
    case "jobLoss": {
      const left = r.facts.monthsLeft;
      out.kicker = H ? `महीने ${w}–${w + 1} · दो महीने आय नहीं` : `Months ${w}–${w + 1} · Two months without pay`;
      out.means = H ? `दो किश्तें छूटने पर आप ${gap} पीछे रह जाएँगे।` : `If two contributions are skipped, you'd be ${gap} short.`;
      if (r.action === "ask") {
        out.suggest = H ? `दो महीने रुकें, फिर महीना ${from} से ${C2} बचाएँ।` : `Pause for two months, then save ${C2} a month from month ${from}.`;
        out.tradeoff = H ? `${left} महीने तक हर महीने ${diff} ज़्यादा। या तारीख आगे बढ़ाएँ।` : `${diff} more a month for ${left} months. Or move the date.`;
        out.approveLabel = H ? "रोकें, फिर पूरा करें" : "Pause, then catch up";
      } else none("Pause. Your cushion covers it.", "रुकें। कुशन इसे संभाल लेता है।");
      out.why = H ? "रोज़ के खर्च आपका इमरजेंसी फंड संभालता है; लक्ष्य रुक सकता है। छूटी रकम बाकी महीनों में बाँटने से तारीख नहीं बदलती।"
        : "Your emergency fund covers living costs; the goal can pause. Spreading the missed amount over the remaining months keeps the date.";
      break;
    }
    case "raise": {
      const inc = inr(p.income * 1.2), ah = inr(Math.max(0, -r.after.gap));
      out.kicker = H ? `महीना ${w} · तनख्वाह 20% बढ़ी` : `Month ${w} · You got a 20% raise`;
      out.means = H ? `आपकी आय अब ${inc} महीना है।` : `Your income is now ${inc} a month.`;
      out.suggest = H ? `बढ़ोतरी का एक चौथाई लक्ष्य में डालें: महीना ${from} से ${C2} बचाएँ।` : `Put a quarter of the raise to the goal: save ${C2} a month from month ${from}.`;
      out.tradeoff = H ? `आप ${ah} आगे रहेंगे, अगले लक्ष्य की शुरुआत। न करें तब भी आप सही रास्ते पर हैं।` : `You'd finish ${ah} ahead, a head start on your next goal. Skip it and you're still on track.`;
      out.approveLabel = H ? `${C2} करें` : `Save ${C2}`;
      out.why = H ? "तनख्वाह बढ़ते ही बचत बढ़ाना सबसे आसान है, क्योंकि उस पैसे को खर्च करने की आदत अभी नहीं बनी।" : "A raise is the easiest moment to save more, before the new money turns into new spending.";
      break;
    }
  }
  return out;
}

// Facts handed to the AI for a "why" explanation. The AI may only use these numbers.
export function momentFacts(r, p, copy) {
  return {
    event: copy.kicker, goal: p.item, monthsToGoal: r.N, target: Math.round(r.target), monthlyNow: r.C, newMonthly: r.after.C2,
    shortIfNothingChanges: Math.round(Math.max(0, r.before.gap)), aheadIfNothingChanges: Math.round(Math.max(0, -r.before.gap)),
    action: r.action, suggestion: copy.suggest, tradeoff: copy.tradeoff,
    ...Object.fromEntries(Object.entries(r.facts || {}).map(([k, v]) => [k, typeof v === "number" ? Math.round(v * 1000) / 1000 : v])),
  };
}

// "25% in months 1–12, 10% in months 13–18, none after" from a simulated path
export function describeGlide(rows, lang = "en") {
  const segs = [];
  rows.forEach((r) => {
    const w = Math.round(r.w * 100);
    const last = segs[segs.length - 1];
    if (last && last.w === w) last.to = r.m; else segs.push({ w, from: r.m, to: r.m });
  });
  if (segs.length === 1 && segs[0].w === 0) return lang === "hi" ? "सारा पैसा डेट फंड में रहता है।" : "Everything stays in a debt fund, so market swings don't touch this money.";
  const part = (s) => s.w === 0
    ? (lang === "hi" ? `आखिरी ${s.to - s.from + 1} महीने कोई इक्विटी नहीं` : `none in the last ${s.to - s.from + 1} months`)
    : (lang === "hi" ? `महीने ${s.from}–${s.to} में ${s.w}%` : `${s.w}% in months ${s.from}–${s.to}`);
  const body = segs.map(part).join(", ");
  return lang === "hi" ? `तारीख पास आते ही इक्विटी घटती है: ${body}।` : `Equity steps down as your date comes closer: ${body}.`;
}
