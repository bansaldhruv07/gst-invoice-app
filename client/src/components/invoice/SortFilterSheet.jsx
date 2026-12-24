// "Sort & Filters" for the invoice list. Changes apply only when Apply is pressed.
import { useState } from "react";
import Sheet from "../mobile/Sheet";
import { useT } from "../../i18n/context";
import { financialYearLabel } from "../../lib/period";
import { SORTS, DATE_FILTERS, STATUS_FILTERS, DEFAULT_VIEW } from "../../lib/invoiceView";

const Group = ({ title, children }) => (
  <fieldset className="px-5 py-4 border-b border-slate-100 last:border-0">
    <legend className="text-sm font-bold text-slate-900 mb-3 float-left w-full">{title}</legend>
    <div className="clear-both flex flex-wrap gap-2">{children}</div>
  </fieldset>
);

function Choice({ checked, onSelect, children }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={`px-3.5 py-2 rounded-full border text-sm font-medium transition-colors ${
        checked ? "bg-blue-600 border-blue-600 text-white" : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
      }`}
    >
      {children}
    </button>
  );
}

export default function SortFilterSheet({ view, onApply, onClose }) {
  const t = useT();
  const [draft, setDraft] = useState(view);
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const yearName = (key) => (key === "this-year" || key === "last-year" ? ` (${financialYearLabel(key)})` : "");

  return (
    <Sheet
      title={t("Sort & Filters")}
      onClose={onClose}
      variant="bottom"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={() => setDraft(DEFAULT_VIEW)}>{t("Clear all")}</button>
          <button type="button" className="btn-primary" onClick={() => onApply(draft)}>{t("Apply")}</button>
        </>
      }
    >
      <Group title={t("Sort by")}>
        {SORTS.map(([key, label]) => (
          <Choice key={key} checked={draft.sort === key} onSelect={() => set({ sort: key })}>{t(label)}</Choice>
        ))}
      </Group>

      <Group title={t("Filter by date")}>
        {DATE_FILTERS.map(([key, label]) => (
          <Choice key={key} checked={draft.period === key} onSelect={() => set({ period: key })}>
            {t(label)}{yearName(key)}
          </Choice>
        ))}
        {draft.period === "custom" && (
          <div className="w-full flex flex-wrap items-center gap-2 pt-1">
            <input type="date" aria-label="From date" value={draft.startDate} onChange={(e) => set({ startDate: e.target.value })} className="input w-auto" />
            <span className="text-sm text-slate-500">{t("to")}</span>
            <input type="date" aria-label="To date" value={draft.endDate} onChange={(e) => set({ endDate: e.target.value })} className="input w-auto" />
          </div>
        )}
      </Group>

      <Group title={t("Filter by")}>
        {STATUS_FILTERS.map(([key, label]) => (
          <Choice key={key} checked={draft.status === key} onSelect={() => set({ status: key })}>{t(label)}</Choice>
        ))}
      </Group>
    </Sheet>
  );
}
