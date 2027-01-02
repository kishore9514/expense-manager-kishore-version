// Credit card EMI schedule. Pure functions, no DOM. Amounts are rupees rounded to paise.
window.CardEmi = (() => {
  const r2 = (x) => Math.round(x * 100) / 100;
  const pad = (n) => String(n).padStart(2, "0");
  // The same day n months later, or the month's last day when it is shorter.
  const addMonths = (date, n) => {
    const [y, m, d] = String(date).split("-").map(Number);
    const first = new Date(y, m - 1 + n, 1);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return `${first.getFullYear()}-${pad(first.getMonth() + 1)}-${pad(Math.min(d, last))}`;
  };
  // e: { principal, rate (% a year), months, gst (% on interest), emi (optional, from the statement, before GST) }
  // One row per instalment: amount is what the card is charged (principal + interest + GST).
  const schedule = (e) => {
    const n = e.months, r = e.rate / 1200;
    const calc = r === 0 ? e.principal / n : e.principal * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
    const emi = r2(e.emi || calc);
    const rows = [];
    let bal = e.principal;
    for (let i = 1; i <= n; i++) {
      const interest = r2(bal * r);
      const principal = i === n ? r2(bal) : r2(Math.min(bal, emi - interest));
      const gst = r2(interest * (e.gst || 0) / 100);
      bal = r2(bal - principal);
      rows.push({ no: i, principal, interest, gst, amount: r2(principal + interest + gst), close: bal });
    }
    return rows;
  };
  return { addMonths, schedule };
})();
