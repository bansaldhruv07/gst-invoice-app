// What a plan costs for a period, and what is saved compared with the price
// before it. Percentages are rounded down so a saving is never overstated.
export function priceOf(plan, period) {
  const yearly = period === "yearly" && plan.yearlyPrice > 0;
  const amount = yearly ? plan.yearlyPrice : plan.price;
  // A year is compared with twelve monthly payments; a month with the regular price
  const before = yearly ? plan.price * 12 : Math.max(plan.listPrice || 0, plan.price);
  const saving = Math.max(0, before - amount);
  return {
    amount,
    before,
    saving,
    percent: before > 0 ? Math.floor((saving / before) * 100) : 0,
    perMonth: yearly ? Math.round(amount / 12) : amount,
  };
}

// What a day of the plan costs, for the price shown. Rounded up, never down.
export function perDay(plan, period) {
  const { amount } = priceOf(plan, period);
  return Math.ceil(amount / (period === "yearly" && plan.yearlyPrice > 0 ? 365 : 30));
}

// What a plan includes, from its own limits: [text, included]. Things a lower plan
// lacks are listed too, so the step up is visible.
export function planPoints(plan) {
  const l = plan.limits || {};
  const f = plan.features || {};
  const count = (n, noun) => (n === -1 ? `Unlimited ${noun}` : `${n} ${noun}`);
  const pro = plan.name === "growth";
  return [
    ...(pro ? [["Everything in Starter, plus:", true, "lead"]] : []),
    ...(pro ? [] : [
      [l.invoicesTotal ? `${l.invoicesPerMonth} invoices in all` : count(l.invoicesPerMonth, "invoices"), true],
      [count(l.buyers, "buyers"), true],
      [count(l.items, "products"), true],
    ]),
    [f.multiUser ? "Staff and accountant logins (up to 10)" : "1 login for your accountant", f.multiUser || f.accountantLogin],
    [l.workers === -1 ? "Attendance, wages and overtime" : "Attendance and wages", l.workers !== 0],
    ...(f.multiUser ? [["Activity log: who did what", true]] : []),
  ].filter(([text, ok]) => text && !(pro && !ok));
}

// What every plan includes. List only things that exist in the app.
export const INCLUDED = [
  "GST invoices and bills of supply as PDF",
  "Four bill designs with your logo and signature",
  "Quotations and credit notes",
  "CGST, SGST and IGST worked out for you",
  "Payment tracking and WhatsApp reminders",
  "Stock with low-stock warnings",
  "Purchases and expenses",
  "Reports and GST working sheets",
  "CSV import and a full backup",
];
