export const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
export const pct = (x, d = 1) => (x * 100).toFixed(d).replace(/\.0$/, "") + "%";
export const signedInr = (n) => (n < 0 ? "-" : "") + inr(Math.abs(n));
