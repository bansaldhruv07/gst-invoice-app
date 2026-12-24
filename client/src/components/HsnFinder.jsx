// Search for an HSN or SAC code and the GST rate usually charged on it.
// With onPick it fills a product; without it, it is a plain look-up.
import { useState, useMemo } from "react";
import { Search, Info } from "lucide-react";
import { searchHsn } from "../lib/hsn";

const KINDS = [["all", "All"], ["goods", "Goods (HSN)"], ["service", "Services (SAC)"]];

export const HSN_DISCLAIMER =
  "A guide only. The right code and rate depend on the exact product, its packing and the rules at the time. Confirm with your accountant before you rely on it.";

export default function HsnFinder({ onPick, autoFocus, initial = "" }) {
  const [query, setQuery] = useState(initial);
  const [kind, setKind] = useState("all");
  const results = useMemo(() => searchHsn(query, kind), [query, kind]);

  return (
    <div>
      <div className="p-4 pb-3 space-y-3 border-b border-slate-200">
        <label className="relative block">
          <span className="sr-only">Search by product, service or code</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input autoFocus={autoFocus} type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search: cement, mobile, atta, repair, or a code like 8517" className="input pl-9" />
        </label>
        <div role="group" aria-label="Show" className="flex gap-1.5">
          {KINDS.map(([value, label]) => (
            <button key={value} type="button" onClick={() => setKind(value)} aria-pressed={kind === value}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                kind === value ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {results.length === 0 ? (
        <div className="px-4 py-10 text-center text-sm text-slate-500">
          <p className="font-semibold text-slate-700">Nothing matches “{query}”.</p>
          <p className="mt-1">Try a simpler word, such as the product's common name, or the first digits of the code. You can always type the code yourself.</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {results.map((row, i) => {
            const body = (
              <>
                <span className="w-16 flex-shrink-0 font-mono text-sm font-bold text-brand-700">{row.code}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-800">{row.name}</span>
                  <span className="block text-xs text-slate-500">
                    {row.kind === "service" ? "Service (SAC)" : "Goods (HSN)"}{row.note && ` · ${row.note}`}
                  </span>
                </span>
                <span className="flex-shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                  {row.rate === 0 ? "0% GST" : `${row.rate}% GST`}
                </span>
              </>
            );
            return (
              <li key={`${row.code}-${i}`}>
                {onPick ? (
                  <button type="button" onClick={() => onPick(row)}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-brand-50 focus-visible:bg-brand-50">
                    {body}
                  </button>
                ) : (
                  <div className="flex items-start gap-3 px-4 py-3">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="flex items-start gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
        <Info aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" /> {HSN_DISCLAIMER}
      </p>
    </div>
  );
}
