export const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
export const pct = (x, d = 1) => (x * 100).toFixed(d).replace(/\.0$/, "") + "%";
export const signedInr = (n) => (n < 0 ? "-" : "") + inr(Math.abs(n));

export const priceTrend = (r) => (r === 0 ? "same price" : r > 0 ? `up ${pct(r)} a year` : `down ${pct(-r)} a year`);
