// The plans side by side, with a monthly or yearly price. Used on the home page
// and on the Plans screen. Every price and saving comes from the plan records.
import { Check, X, Sparkles } from "lucide-react";
import { rupees } from "../lib/format";
import { priceOf, perDay, planPoints } from "../lib/pricing";

export function PeriodSwitch({ period, onChange, plans }) {
  const best = Math.max(0, ...plans.map((p) => priceOf(p, "yearly").percent));
  return (
    <div role="group" aria-label="Billing period" className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
      {[["monthly", "Monthly"], ["yearly", "Yearly"]].map(([key, label]) => (
        <button key={key} type="button" aria-pressed={period === key} onClick={() => onChange(key)}
          className={`flex items-center gap-2 h-10 px-4 rounded-xl text-sm font-bold transition ${
            period === key ? "bg-[#1C2763] text-white shadow-lg" : "text-slate-600 hover:text-[#1C2763]"
          }`}>
          {label}
          {key === "yearly" && best > 0 && (
            <span className={`rounded-full px-2 py-0.5 text-[11px] ${period === key ? "bg-[#F4A62A] text-[#1C2763]" : "bg-emerald-100 text-emerald-800"}`}>
              Save up to {best}%
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

// `action(plan, featured)` draws the button; `current` is the name of the plan in use
export default function PlanCards({ plans, period, current, action }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-left items-stretch">
      {plans.map((plan) => {
        const { amount, before, percent, perMonth, saving } = priceOf(plan, period);
        const featured = plan.name === "growth";
        const free = amount === 0;
        const yearly = period === "yearly" && !free;
        const inUse = current === plan.name;
        const dark = featured;
        return (
          <article key={plan._id} aria-label={`${plan.displayName} plan`}
            className={`relative flex flex-col rounded-3xl border p-6 transition duration-300 hover:-translate-y-1 hover:shadow-2xl ${
              dark ? "border-[#1C2763] bg-[#1C2763] text-white shadow-xl md:scale-[1.03]"
                : inUse ? "border-brand-600 bg-white ring-2 ring-brand-600" : "border-slate-200 bg-white"
            }`}>
            {featured && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-[#F4A62A] px-3 py-1 text-xs font-bold text-[#1C2763] shadow">
                <Sparkles className="w-3.5 h-3.5" /> Most popular
              </span>
            )}
            <div className="flex items-center justify-between gap-2 min-h-[1.75rem]">
              <h3 className={`text-lg font-bold ${dark ? "text-white" : "text-slate-900"}`}>{plan.displayName}</h3>
              {inUse && <span className="badge bg-brand-50 text-brand-700 border-brand-200">Your plan</span>}
            </div>
            <p className={`mt-1 min-h-[2.5rem] text-sm ${dark ? "text-indigo-200" : "text-slate-500"}`}>
              {plan.name === "free" ? "Try it with real bills" : plan.name === "starter" ? "All your billing, no limits" : "Run the whole business from one place"}
            </p>

            <p className="mt-3 flex items-center gap-2 min-h-[1.75rem] text-sm">
              {before > amount && (
                <>
                  <s className={dark ? "text-indigo-300" : "text-slate-400"}>{rupees(before)}{yearly ? " a year" : ""}</s>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                    {percent}% off{!yearly ? " · Launch price" : ""}
                  </span>
                </>
              )}
            </p>
            <p className={`flex items-baseline gap-1 ${dark ? "text-white" : "text-slate-900"}`}>
              <span className="text-5xl font-bold tabular tracking-tight">{rupees(yearly ? perMonth : amount)}</span>
              <span className={`text-sm font-medium ${dark ? "text-indigo-200" : "text-slate-400"}`}>{free ? "forever" : "/month"}</span>
            </p>
            <p className={`mt-1 min-h-[2.5rem] text-xs ${dark ? "text-indigo-200" : "text-slate-500"}`}>
              {free ? "No card needed"
                : yearly ? `${rupees(amount)} paid once for 12 months${saving > 0 ? `. You save ${rupees(saving)}` : ""}. Does not renew by itself.`
                  : "Renews by itself every month. Cancel any time."}
              {!free && <b className={`block mt-0.5 ${dark ? "text-[#F4A62A]" : "text-emerald-700"}`}>Just {rupees(perDay(plan, period))} a day</b>}
            </p>

            <ul className="mt-5 mb-6 space-y-2.5 text-sm">
              {planPoints(plan).map(([text, ok, kind]) => (
                <li key={text} className={`flex items-start gap-2 ${kind === "lead" ? "font-bold" : ""} ${ok ? (dark ? "text-white" : "text-slate-700") : (dark ? "text-indigo-300/70" : "text-slate-400")}`}>
                  {kind === "lead" ? null : ok
                    ? <Check className={`w-4 h-4 mt-0.5 flex-shrink-0 ${dark ? "text-[#F4A62A]" : "text-brand-600"}`} strokeWidth={3} />
                    : <X className="w-4 h-4 mt-0.5 flex-shrink-0" strokeWidth={2.5} />}
                  <span className={ok ? "" : "line-through decoration-1"}>{text}</span>
                </li>
              ))}
            </ul>
            <div className="mt-auto">{action(plan, featured)}</div>
          </article>
        );
      })}
    </div>
  );
}
