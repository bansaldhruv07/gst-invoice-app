// Lets a bill use any of the business's saved bank accounts.
import { useState, useEffect } from "react";
import api from "../../api/axios";

export default function SavedAccounts({ onUse, onNone }) {
  const [accounts, setAccounts] = useState(null);

  useEffect(() => {
    let live = true;
    api.get("/bank-accounts")
      .then(({ data }) => { if (live) setAccounts(data.accounts); })
      .catch(() => { if (live) setAccounts([]); });
    return () => { live = false; };
  }, []);

  if (!accounts) return <p className="px-4 py-3 text-sm text-slate-500">Loading your bank accounts…</p>;
  return (
    <div className="border-b border-slate-200 bg-brand-50/60">
      <p className="px-4 pt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Your saved bank accounts</p>
      {accounts.length === 0 && (
        <p className="px-4 py-3 text-sm text-slate-600">None saved yet. Add them under Settings, or type the details below.</p>
      )}
      <ul>
        {accounts.map((a) => (
          <li key={a.id}>
            <button type="button" onClick={() => onUse(a)}
              className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-brand-50">
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-800">
                  {a.bankName}{a.primary && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">Primary</span>}
                </span>
                <span className="block text-xs text-slate-500">{a.holderName} · {a.accountNumber}</span>
              </span>
              <span className="text-sm font-semibold text-brand-700">Use</span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onNone}
        className="block w-full px-4 py-2.5 text-left text-sm font-semibold text-slate-600 border-t border-slate-200 hover:bg-white">
        Do not print bank details on this bill
      </button>
    </div>
  );
}
