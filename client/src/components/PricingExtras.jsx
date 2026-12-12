// Under the plans: a side-by-side list, what makes buying safe, and the usual questions.
import { Check, X, ShieldCheck, RefreshCw, Download, Smartphone } from "lucide-react";
import { INCLUDED } from "../lib/pricing";

const FAQ = [
  ["Will I be charged without asking?", "Only for the monthly plan you chose. It renews by itself through UPI AutoPay or your card, and Razorpay tells you before each payment. Yearly is a single payment that does not renew by itself."],
  ["Can I cancel?", "Yes, any time from the Plans screen. You keep the plan until the end of the period you paid for."],
  ["What if I stop paying?", "Nothing is deleted. You move to the Free plan: everything you made stays readable and downloadable, and you can bill up to its limit."],
  ["What is the difference between Starter and Pro?", "Starter is for billing: unlimited invoices, buyers and products, and one login for your accountant. Pro adds attendance and wages for your workers, and logins for your staff."],
  ["Is my data mine?", "Yes. Download a full backup whenever you like, with no fee."],
];

const yes = <Check className="w-4 h-4 mx-auto text-emerald-600" strokeWidth={3} aria-label="Included" />;
const no = <X className="w-4 h-4 mx-auto text-slate-300" strokeWidth={2.5} aria-label="Not included" />;

export function PlanCompare({ plans }) {
  const by = Object.fromEntries(plans.map((p) => [p.name, p]));
  const cols = ["free", "starter", "growth"].filter((n) => by[n]).map((n) => by[n]);
  const num = (n) => (n === -1 ? "Unlimited" : n);
  const rows = [
    ["Invoices", (p) => (p.limits.invoicesTotal ? `${p.limits.invoicesPerMonth} in all` : num(p.limits.invoicesPerMonth))],
    ["Buyers", (p) => num(p.limits.buyers)],
    ["Products", (p) => num(p.limits.items)],
    ["Accountant login", (p) => (p.features.accountantLogin || p.features.multiUser ? yes : no)],
    ["Staff logins and activity log", (p) => (p.features.multiUser ? yes : no)],
    ["Attendance, wages and overtime", (p) => (p.limits.workers !== 0 ? yes : no)],
    ...INCLUDED.slice(0, 6).map((item) => [item, () => yes]),
  ];
  return (
    <section aria-label="Compare plans" className="card overflow-x-auto">
      <table className="w-full min-w-[34rem] text-sm">
        <caption className="sr-only">What each plan includes</caption>
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50">
            <th scope="col" className="px-4 py-3 text-left font-bold text-slate-900">Compare plans</th>
            {cols.map((p) => (
              <th key={p._id} scope="col" className={`px-4 py-3 text-center font-bold ${p.name === "growth" ? "text-[#1C2763] bg-amber-50" : "text-slate-900"}`}>{p.displayName}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map(([label, cell]) => (
            <tr key={label}>
              <th scope="row" className="px-4 py-2.5 text-left font-medium text-slate-700">{label}</th>
              {cols.map((p) => (
                <td key={p._id} className={`px-4 py-2.5 text-center font-semibold text-slate-800 ${p.name === "growth" ? "bg-amber-50/60" : ""}`}>{cell(p)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function Assurances() {
  const items = [
    [RefreshCw, "Cancel any time", "No lock-in. You keep what you paid for."],
    [ShieldCheck, "Safe payments", "UPI, cards and net banking through Razorpay."],
    [Download, "Your data is yours", "Download a full backup whenever you like."],
    [Smartphone, "Made for phones", "Bill from the shop counter in a few taps."],
  ];
  return (
    <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-left">
      {items.map(([Icon, title, text]) => (
        <li key={title} className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <Icon className="w-5 h-5 mt-0.5 flex-shrink-0 text-[#1C2763]" />
          <div>
            <p className="text-sm font-bold text-slate-900">{title}</p>
            <p className="mt-0.5 text-xs text-slate-500">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function PriceFaq() {
  return (
    <section aria-label="Questions about plans" className="card divide-y divide-slate-100">
      <h2 className="px-5 py-4 text-sm font-bold text-slate-900">Before you choose</h2>
      {FAQ.map(([question, answer]) => (
        <details key={question} className="group px-5 py-3.5">
          <summary className="cursor-pointer list-none text-sm font-semibold text-slate-800 flex justify-between gap-3">
            {question}
            <span aria-hidden="true" className="text-slate-400 transition group-open:rotate-45">+</span>
          </summary>
          <p className="mt-2 text-sm text-slate-600">{answer}</p>
        </details>
      ))}
    </section>
  );
}
