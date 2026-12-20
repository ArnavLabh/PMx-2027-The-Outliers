// Groww Goals allocation engine: a pure, deterministic port of the audited model
// (outputs/PMx_Goal_Engine_Model.xlsx v1.1). Same inputs always give the same plan.
// Returns are credited monthly at the effective rate equal to the annual rate;
// contributions land at month end; asks are rounded UP to the nearest Rs 100.

export const DEFAULTS = {
  item: "Bike",
  priceToday: 120000,
  inflation: 0.05,
  usualInflation: 0.05,
  months: 24,
  savings: 40000,
  capacity: 3000,
  income: 35000,
  retSavings: 0.03,
  retDebt: 0.07,
  retEquityPlan: 0.10,
  retEquityLong: 0.12,
  eqStress: -0.20,
  bands: { b1: 25, b2: 13, b3: 7, c25: 0.40, c13: 0.25, c7: 0.10, c0: 0 },
  varMult: 0.5,
  variableIncome: false,
  hasEmergencyFund: true,
  topUpMaxPct: 0.10,
  holdBand: 0.02,
  round: 100,
  raiseShare: 0.25,
};

export const SCENARIO_PARAMS = {
  rally: { ret: 0.25, month: 12 },
  dip: { size: -0.15, month: 18 },
  inflation: { y1: 0.10, detect: 12 },
  rateCut: { cut: 0.005, month: 6 },
  gst: { cut: 0.10, month: 9 },
  jobLoss: { start: 13, months: 2 },
  raise: { pct: 0.20, month: 12 },
};

export const LOAN_RATES = [0.1025, 0.17, 0.261];

const mr = (a) => Math.pow(1 + a, 1 / 12) - 1;
const ceilTo = (x, step) => Math.ceil(x / step - 1e-9) * step;

export const target = (p) => p.priceToday * Math.pow(1 + p.inflation, p.months / 12);
export const riskMod = (p) => (!p.hasEmergencyFund ? 0 : p.variableIncome ? p.varMult : 1);

export function glideCap(monthsLeft, p) {
  const b = p.bands;
  const cap = monthsLeft >= b.b1 ? b.c25 : monthsLeft >= b.b2 ? b.c13 : monthsLeft >= b.b3 ? b.c7 : b.c0;
  return cap * riskMod(p);
}

// Generic 24-row path, mirrors one "block" of the spreadsheet.
export function simulate(p, o) {
  const N = p.months;
  const T = o.target ?? target(p);
  const S0 = o.start ?? p.savings;
  const rows = [];
  for (let m = 1; m <= N; m++) {
    const L = N - m + 1;
    let w = 0;
    if (m <= (o.switchM ?? 99)) {
      w = o.wMode === "all" ? 1 : o.wMode === "glide" ? glideCap(L, p) : 0;
    }
    const er = m <= (o.eqAltUntil ?? 0) ? o.eqAlt : (o.eqBase ?? p.retEquityPlan);
    const dBase = o.debtRet ?? p.retDebt;
    const dr = m >= (o.debtCutFrom ?? 99) ? dBase - (o.debtCut ?? 0) : dBase;
    const shock = m === (o.shockM ?? 0) ? o.shockSize : 0;
    const g = w * Math.pow(1 + er, 1 / 12) * (1 + shock) + (1 - w) * Math.pow(1 + dr, 1 / 12);
    const cpre = m >= (o.zeroFrom ?? 99) && m <= (o.zeroTo ?? 0) ? 0 : o.C1;
    rows.push({ m, L, w, er, dr, shock, g, cpre });
  }
  // growth from end of month m to the goal date
  for (let i = N - 1; i >= 0; i--) rows[i].K = i === N - 1 ? 1 : rows[i + 1].K * rows[i + 1].g;
  const G0 = rows[0].K * rows[0].g;
  const c2From = o.C2From ?? 99;
  let C2u = o.C1;
  let C2 = o.C1;
  if (o.C2 === "solve") {
    const fixed = rows.filter((r) => r.m < c2From).reduce((s, r) => s + r.cpre * r.K, 0);
    const kSum = rows.filter((r) => r.m >= c2From).reduce((s, r) => s + r.K, 0);
    C2u = (T - S0 * G0 - fixed) / kSum;
    C2 = ceilTo(C2u, p.round);
  } else if (typeof o.C2 === "number") {
    C2u = o.C2;
    C2 = ceilTo(o.C2, p.round);
  }
  let bal = S0;
  for (const r of rows) {
    r.c = r.m >= c2From ? C2 : r.cpre;
    bal = bal * r.g + r.c;
    r.bal = bal;
  }
  const end = bal;
  const gap = T - end;
  const status = gap <= 0 ? "on-track" : gap <= p.holdBand * T ? "hold-band" : "short";
  return { rows, end, gap, gapPct: gap / T, status, C2, C2u, G0, target: T };
}

function solveLevel(p, o) {
  // constant contribution that lands exactly on target (unrounded)
  const zero = simulate(p, { ...o, C1: 0 });
  const kSum = zero.rows.reduce((s, r) => s + r.K, 0);
  return (zero.target - (o.start ?? p.savings) * zero.G0) / kSum;
}

const fvDebt = (p, months, C, r = p.retDebt, S0 = p.savings) => {
  const k = mr(r);
  return S0 * Math.pow(1 + k, months) + C * (Math.pow(1 + k, months) - 1) / k;
};

export function requiredReturn(p) {
  const T = target(p);
  let lo = -0.5, hi = 1;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (fvDebt(p, p.months, p.capacity, mid) < T) lo = mid; else hi = mid;
  }
  return hi;
}

// Everything the reality-check screen needs.
export function startingPlan(p) {
  const T = target(p);
  const k = mr(p.retDebt);
  const n = p.months;
  const savingsOnly = simulate(p, { wMode: "none", debtRet: p.retSavings, C1: p.capacity });
  const debtOnly = simulate(p, { wMode: "none", C1: p.capacity });
  const safeCu = (T - p.savings * Math.pow(1 + k, n)) * k / (Math.pow(1 + k, n) - 1);
  const safeC = ceilTo(Math.max(0, safeCu), p.round);
  const balCu = solveLevel(p, { wMode: "glide" });
  const balC = ceilTo(Math.max(0, balCu), p.round);
  const safe = simulate(p, { wMode: "none", C1: safeC });
  const balanced = simulate(p, { wMode: "glide", C1: balC });
  const balancedBad = simulate(p, { wMode: "glide", C1: balC, eqAlt: p.eqStress, eqAltUntil: 12 });
  const badGap = Math.max(0, balancedBad.gap);
  const badTopUp = badGap / Math.max(1, n - 12);
  const equityAllowed = riskMod(p) > 0 && badTopUp <= p.topUpMaxPct * p.income && n > 6;
  const friend = simulate(p, { wMode: "all", eqBase: p.retEquityLong, C1: p.capacity });
  const friendDip = simulate(p, { wMode: "all", eqBase: p.retEquityLong, C1: p.capacity, shockM: momentMonths(n).dip, shockSize: SCENARIO_PARAMS.dip.size });
  // levers at stated capacity, all debt
  let leverMonth = null;
  for (let m = n; m <= n + 24; m++) {
    const Tm = p.priceToday * Math.pow(1 + p.inflation, m / 12);
    if (fvDebt(p, m, p.capacity) >= Tm) { leverMonth = m; break; }
  }
  const maxPrice = debtOnly.end / Math.pow(1 + p.inflation, n / 12);
  const topUpNow = Math.max(0, T - debtOnly.end) / Math.pow(1 + k, n);
  // save vs EMI (loan for price today minus savings, over the same months)
  const loan = Math.max(0, p.priceToday - p.savings);
  const emi = LOAN_RATES.map((rate) => {
    const r = rate / 12;
    const pay = loan > 0 ? (loan * r) / (1 - Math.pow(1 + r, -n)) : 0;
    const total = p.savings + pay * n;
    return { rate, emi: pay, interest: pay * n - loan, total, extra: total - (p.savings + safeC * n) };
  });
  return {
    target: T,
    savingsOnly, debtOnly,
    reachableWithoutEquity: debtOnly.end >= T,
    requiredReturn: requiredReturn(p),
    safeCu, safeC, safe,
    balCu, balC, balanced, equitySaving: safeCu - balCu,
    badGap, badTopUp, equityAllowed,
    friend, friendDip,
    levers: { month: leverMonth, maxPrice, topUpNow },
    emi,
  };
}

// When each life event happens, relative to the goal date. For a 24-month goal this is
// exactly the brief: rally by 12, dip at 18, price shock at 12, rate cut at 6, tax cut at 9,
// pay gap 13-14, raise at 12.
export function momentMonths(N) {
  const half = Math.max(2, Math.round(N / 2));
  return {
    rally: half,
    dip: N >= 12 ? N - 6 : Math.max(2, Math.round(N * 0.75)),
    inflation: Math.min(12, half),
    rateCut: Math.max(1, Math.min(6, Math.round(N / 4))),
    gst: Math.max(1, Math.round(N * 0.375)),
    jobLoss: Math.max(1, Math.min(half + 1, N - 3)),
    raise: half,
  };
}

// A moment: what happens if nothing changes, and what the engine proposes.
export function runMoment(p, plan, key) {
  const base = plan === "balanced" ? { wMode: "glide" } : { wMode: "none" };
  const sp = startingPlan(p);
  const C = plan === "balanced" ? sp.balC : sp.safeC;
  const T = target(p);
  const N = p.months;
  const M = momentMonths(N);
  const when = M[key];
  const hasEquity = plan === "balanced" && riskMod(p) > 0;
  const S = SCENARIO_PARAMS;
  const holdOr = (before, from, extra = {}) => {
    if (before.status !== "short") return { action: "hold", after: before, from };
    const after = simulate(p, { ...extra, C1: C, C2From: from, C2: "solve" });
    return { action: "ask", after, from };
  };
  let o, before, res, facts = {};
  switch (key) {
    case "rally": {
      const annual = Math.pow(1 + S.rally.ret, 12 / when) - 1;
      o = { ...base, C1: C, eqAlt: annual, eqAltUntil: when };
      before = simulate(p, o);
      const bal = before.rows[when - 1].bal;
      const k = mr(p.retDebt), rem = N - when;
      const lockTest = bal * Math.pow(1 + k, rem) + C * (Math.pow(1 + k, rem) - 1) / k;
      facts = { balAtCheck: bal, lockTest };
      if (!hasEquity || before.rows.slice(0, when).every((r) => r.w === 0)) { res = { action: "no-effect", after: before }; break; }
      if (lockTest >= T) {
        const after = simulate(p, { ...o, switchM: when, C2From: when + 1, C2: "solve" });
        res = { action: "lock", after, keepEnd: lockTest, from: when + 1 };
      } else res = { action: "hold", after: before };
      break;
    }
    case "dip": {
      o = { ...base, C1: C, shockM: when, shockSize: S.dip.size };
      before = simulate(p, o);
      const plain = simulate(p, { ...base, C1: C });
      facts = { loss: plain.rows[when - 1].bal - before.rows[when - 1].bal, equityShare: before.rows[when - 1].w, monthsLeft: N - when };
      res = !hasEquity || facts.equityShare === 0 ? { action: "no-effect", after: before } : holdOr(before, when + 1, o);
      break;
    }
    case "inflation": {
      const T2 = p.priceToday * Math.pow(1 + S.inflation.y1, when / 12) * Math.pow(1 + p.inflation, (N - when) / 12);
      o = { ...base, C1: C, target: T2 };
      before = simulate(p, o);
      facts = { newTarget: T2, oldTarget: T };
      res = holdOr(before, when + 1, o);
      break;
    }
    case "rateCut": {
      o = { ...base, C1: C, debtCut: S.rateCut.cut, debtCutFrom: when + 1 };
      before = simulate(p, o);
      res = holdOr(before, when + 1, o);
      break;
    }
    case "gst": {
      const T3 = T * (1 - S.gst.cut);
      o = { ...base, C1: C, target: T3 };
      before = simulate(p, o);
      const after = simulate(p, { ...o, switchM: when, C2From: when + 1, C2: "solve" });
      const keep = simulate(p, { ...o, switchM: when });
      facts = { newTarget: T3, oldTarget: T };
      res = { action: "derisk", after, keepEnd: keep.end, from: when + 1 };
      break;
    }
    case "jobLoss": {
      const z = { zeroFrom: when, zeroTo: when + S.jobLoss.months - 1 };
      o = { ...base, C1: C, ...z };
      before = simulate(p, o);
      res = holdOr(before, when + S.jobLoss.months, o);
      facts = { monthsLeft: N - (when + S.jobLoss.months) + 1 };
      break;
    }
    case "raise": {
      o = { ...base, C1: C };
      before = simulate(p, o);
      const after = simulate(p, { ...o, C2From: when + 1, C2: C + p.income * S.raise.pct * p.raiseShare });
      res = { action: "suggest", after, from: when + 1 };
      break;
    }
    default:
      throw new Error("unknown moment " + key);
  }
  return { key, plan, C, target: T, before, when, N, ...res, facts };
}

export const MOMENT_KEYS = ["rally", "dip", "inflation", "rateCut", "gst", "jobLoss", "raise"];
