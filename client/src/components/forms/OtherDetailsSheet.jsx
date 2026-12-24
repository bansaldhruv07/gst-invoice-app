// "Add Other Details": order and delivery references, extra charges (freight and
// the like), TCS, and two free fields. The charges are worked out here the same
// way the server does it, so the figures shown are the ones that get saved.
import { useState } from "react";
import Sheet from "../mobile/Sheet";
import { Cells, Cell } from "../mobile/Rows";
import FieldInput from "../FieldInput";
import { money } from "../../lib/format";
import { CHARGES, TCS_MODES, calculateCharge } from "../../lib/gst";

const REFERENCES = [
  ["poNumber", "PO Number", "text", "Customer's purchase order"],
  ["poDate", "PO Date", "date"],
  ["challanNumber", "Challan Number", "text", "Printed on the bill"],
  ["dueDate", "Due Date", "date"],
  ["ewayBillNumber", "E-Way Bill Number", "text", "12 digits"],
  ["salesPerson", "Sales Person", "text", "Who made this sale"],
  ["placeOfSupply", "Place Of Supply", "text", "Place Of Supply"],
];
const OPTIONAL = [
  ["optionalField1", "Optional Field 1"], ["optionalValue1", "Optional Value 1"],
  ["optionalField2", "Optional Field 2"], ["optionalValue2", "Optional Value 2"],
  ["notes", "Note"],
];
const PREFERENCES = [["exclusive", "Tax Exclusive"], ["inclusive", "Tax Inclusive"], ["none", "No GST"]];
const RATES = [0, 0.25, 3, 5, 12, 18, 28];

const Band = ({ children }) => (
  <h3 className="px-4 py-2.5 bg-slate-100 border-y border-slate-200 text-sm font-bold text-slate-700">{children}</h3>
);

export default function OtherDetailsSheet({ values, other, taxType, billOfSupply, onSave, onClose }) {
  const [form, setForm] = useState(values);
  const [extra, setExtra] = useState(other);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setCharge = (key, patch) =>
    setExtra((o) => ({ ...o, charges: { ...o.charges, [key]: { ...o.charges[key], ...patch } } }));
  const noGst = billOfSupply || extra.preference === "none";

  return (
    <Sheet title="Other Details" onClose={onClose} onSubmit={() => onSave(form, extra)}
      action={<button type="submit" className="sm:hidden px-3 py-2 font-bold text-brand-700">Save</button>}
      footer={<button type="submit" className="btn-primary h-12 sm:h-10">Save</button>}>
      <Cells>
        {REFERENCES.map(([key, label, type, placeholder]) => (
          <Cell key={key} label={label}>
            {key === "ewayBillNumber" ? (
              <FieldInput kind="ewayBill" className="cell-input" value={form[key] ?? ""} onChange={(v) => set(key, v)} placeholder={placeholder} />
            ) : (
              <input type={type} placeholder={placeholder} className="cell-input" value={form[key] ?? ""}
                maxLength={key === "salesPerson" ? 60 : undefined} onChange={(e) => set(key, e.target.value)} />
            )}
          </Cell>
        ))}
      </Cells>

      <Band>Other Charges</Band>
      <label className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-100 cursor-pointer">
        <span>
          <span className="block text-sm font-bold">Reverse Charge</span>
          <span className="block text-xs text-slate-500">Is this transaction applicable for reverse charge?</span>
        </span>
        <input type="checkbox" role="switch" className="switch" checked={Boolean(form.reverseCharge)} onChange={(e) => set("reverseCharge", e.target.checked)} />
      </label>

      <div className="px-4 py-3.5 border-b border-slate-100">
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="text-sm font-bold">TCS (Tax Collected at Source)</span>
          <input type="checkbox" role="switch" className="switch" checked={extra.tcsEnabled} onChange={(e) => setExtra((o) => ({ ...o, tcsEnabled: e.target.checked }))} />
        </label>
        {extra.tcsEnabled && (
          <div className="mt-3 grid grid-cols-[7rem_1fr] gap-2 animate-rise">
            <input type="number" min="0" step="0.01" aria-label="TCS value" placeholder="0" className="input" value={extra.tcsValue}
              onChange={(e) => setExtra((o) => ({ ...o, tcsValue: e.target.value }))} />
            <select aria-label="TCS is worked out" className="input" value={extra.tcsMode} onChange={(e) => setExtra((o) => ({ ...o, tcsMode: e.target.value }))}>
              {TCS_MODES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        )}
      </div>

      <fieldset className="px-4 py-3.5 border-b border-slate-100" disabled={billOfSupply}>
        <legend className="text-sm font-bold float-left w-full mb-2">Tax Preference</legend>
        <div className="clear-both flex flex-wrap gap-x-6 gap-y-1">
          {PREFERENCES.map(([value, label]) => (
            <label key={value} className="flex items-center gap-2 py-1.5 text-sm cursor-pointer">
              <input type="radio" name="chargesPreference" className="w-5 h-5" checked={(billOfSupply ? "none" : extra.preference) === value}
                onChange={() => setExtra((o) => ({ ...o, preference: value }))} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <ul className="divide-y divide-slate-100 border-b border-slate-200">
        {CHARGES.map(([key, label]) => {
          const entry = extra.charges[key] || {};
          const result = calculateCharge({ amount: entry.amount, gstPercent: entry.gstPercent }, extra.preference, taxType, billOfSupply);
          return (
            <li key={key} className="px-4 py-3">
              <p className="text-sm font-bold mb-2">{label}</p>
              {key === "other" && (
                <input aria-label="Name of the other charge" placeholder="Charge name (for example, Handling)" maxLength={60} className="input mb-2"
                  value={entry.name || ""} onChange={(e) => setCharge(key, { name: e.target.value })} />
              )}
              <div className="grid grid-cols-3 gap-2">
                <label className="min-w-0">
                  <span className="block text-xs text-slate-500">Taxable Amount</span>
                  <input type="number" min="0" step="0.01" placeholder="0" className="input" value={entry.amount ?? ""}
                    onChange={(e) => setCharge(key, { amount: e.target.value })} />
                </label>
                <label className="min-w-0">
                  <span className="block text-xs text-slate-500">GST</span>
                  <select className="input" disabled={noGst} value={noGst ? 0 : entry.gstPercent ?? 18}
                    onChange={(e) => setCharge(key, { gstPercent: Number(e.target.value) })}>
                    {RATES.map((r) => <option key={r} value={r}>{r}%</option>)}
                  </select>
                </label>
                <div className="min-w-0">
                  <span className="block text-xs text-slate-500">Final Amount</span>
                  <p className="input flex items-center bg-slate-50 text-slate-700 tabular truncate" aria-label={`${label} final amount`}>
                    {Number(entry.amount) > 0 ? money(result.totalAmount) : "—"}
                  </p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <Band>Optional Details</Band>
      <Cells>
        {OPTIONAL.map(([key, label]) => (
          <Cell key={key} label={label} wide={key === "notes"}>
            <input className="cell-input" value={form[key] ?? ""} maxLength={key === "notes" ? 500 : 100} onChange={(e) => set(key, e.target.value)} />
          </Cell>
        ))}
      </Cells>
    </Sheet>
  );
}
