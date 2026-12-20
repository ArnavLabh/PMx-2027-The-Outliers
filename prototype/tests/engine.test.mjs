// Checks the JS engine against the audited spreadsheet (model v1.1, Outputs tab).
import { DEFAULTS as p, startingPlan, runMoment } from "../lib/engine.js";
import assert from "node:assert/strict";

const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;
const checks = [];
const ok = (name, cond, got) => { checks.push([name, cond, got]); };

const sp = startingPlan(p);
ok("target 1,32,300", near(sp.target, 132300, 0.5), sp.target);
ok("savings only 1,16,515", near(sp.savingsOnly.end, 116515.49), sp.savingsOnly.end);
ok("debt only 1,22,678", near(sp.debtOnly.end, 122677.65), sp.debtOnly.end);
ok("required return 13.05%", near(sp.requiredReturn, 0.1305, 0.0005), sp.requiredReturn);
ok("safe C unrounded 3,375.47", near(sp.safeCu, 3375.47, 0.05), sp.safeCu);
ok("safe C 3,400", sp.safeC === 3400, sp.safeC);
ok("balanced C unrounded 3,352.12", near(sp.balCu, 3352.12, 0.05), sp.balCu);
ok("balanced C 3,400", sp.balC === 3400, sp.balC);
ok("equity saving 23.36", near(sp.equitySaving, 23.36, 0.05), sp.equitySaving);
ok("bad-year gap 3,894", near(sp.badGap, 3894.02), sp.badGap);
ok("equity allowed", sp.equityAllowed === true, sp.equityAllowed);
ok("friend 1,30,608", near(sp.friend.end, 130607.73), sp.friend.end);
ok("friend dip 1,14,258", near(sp.friendDip.end, 114257.67), sp.friendDip.end);
ok("lever month 28", sp.levers.month === 28, sp.levers.month);
ok("lever max price 1,11,272", near(sp.levers.maxPrice, 111272.24), sp.levers.maxPrice);
ok("lever top-up 8,405", near(sp.levers.topUpNow, 8404.54), sp.levers.topUpNow);
ok("safe plan end 1,32,929", near(sp.safe.end, 132928.53), sp.safe.end);
ok("EMI extra @17% 13,329", near(sp.emi[1].extra, 13329.15), sp.emi[1].extra);
ok("EMI extra @10.25% 7,220", near(sp.emi[0].extra, 7219.97), sp.emi[0].extra);
ok("EMI extra @26.1% 21,936", near(sp.emi[2].extra, 21936.03), sp.emi[2].extra);

const b = (k) => runMoment(p, "balanced", k);
const r = b("rally");
ok("rally m12 87,370", near(r.facts.balAtCheck, 87370.32), r.facts.balAtCheck);
ok("rally lock", r.action === "lock", r.action);
ok("rally offer 3,200", r.after.C2 === 3200, r.after.C2);
ok("rally keep end 1,35,579", near(r.keepEnd, 135579.26), r.keepEnd);
const d = b("dip");
ok("dip loss 1,589", near(d.facts.loss, 1588.58), d.facts.loss);
ok("dip gap 413 hold", near(d.before.gap, 412.99) && d.action === "hold", [d.before.gap, d.action]);
const i = b("inflation");
ok("inflation target 1,38,600", near(i.facts.newTarget, 138600, 0.5), i.facts.newTarget);
ok("inflation gap 5,070", near(i.before.gap, 5069.75), i.before.gap);
ok("inflation ask 3,900", i.action === "ask" && i.after.C2 === 3900, [i.action, i.after.C2]);
const rc = b("rateCut");
ok("rate cut -598 hold", near(rc.before.gap, -597.98) && rc.action === "hold", [rc.before.gap, rc.action]);
const g = b("gst");
ok("gst target 1,19,070", near(g.facts.newTarget, 119070, 0.5), g.facts.newTarget);
ok("gst offer 2,500", g.after.C2 === 2500, g.after.C2);
const j = b("jobLoss");
ok("job loss gap 5,992", near(j.before.gap, 5991.99), j.before.gap);
ok("job loss catch-up 4,000", j.action === "ask" && j.after.C2 === 4000, [j.action, j.after.C2]);
const rs = b("raise");
ok("raise 5,200", rs.after.C2 === 5200, rs.after.C2);
ok("raise surplus 23,521", near(-rs.after.gap, 23521.37), -rs.after.gap);

// Safe plan sanity: equity moments have no effect, others still close the gap
const sd = runMoment(p, "safe", "dip");
ok("safe dip no effect", sd.action === "no-effect", sd.action);
for (const k of ["inflation", "jobLoss"]) {
  const s = runMoment(p, "safe", k);
  ok(`safe ${k} closes gap`, s.after.gap <= 0, s.after.gap);
}

let fail = 0;
for (const [n, c, got] of checks) { if (!c) fail++; console.log(`${c ? "PASS" : "FAIL"}  ${n}${c ? "" : "  got " + JSON.stringify(got)}`); }
console.log(`\n${checks.length - fail}/${checks.length} checks pass`);
assert.equal(fail, 0);
