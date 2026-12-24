import { useState } from "react";
import api from "../api/axios";
import toast from "react-hot-toast";
import { useBusiness } from "../context/BusinessContext";
import { STATE_OPTIONS, GST_STATES, stateCodeFor } from "../lib/states";
import FieldInput from "../components/FieldInput";
import { defaultTerms } from "../lib/terms";
import { Spinner, EmptyState } from "../components/ui";
import AccountSettings from "../components/AccountSettings";
import ProfileCard from "../components/ProfileCard";
import BankAccounts from "../components/BankAccounts";
import BillDesignPicker from "../components/BillDesignPicker";
import { useCan } from "../context/AuthContext";

function Section({ title, hint, children }) {
  return (
    <section className="grid lg:grid-cols-[15rem_1fr] gap-x-8 gap-y-3 py-6">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{hint}</p>
      </div>
      <div className="card p-5 grid sm:grid-cols-2 gap-4">{children}</div>
    </section>
  );
}

function Field({ label, wide, children, note }) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="label">{label}</span>
      {children}
      {note && <span className="block mt-1 text-xs text-slate-500">{note}</span>}
    </label>
  );
}

function nextNumberExample(prefix, start) {
  const now = new Date();
  const year = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return `${prefix || "INV-"}${year}-${String((year + 1) % 100).padStart(2, "0")}/${start || 1}`;
}

// Bank accounts are kept in their own list, so they are not part of this form
const withoutBank = ({ bankName, bankAccount, bankIfsc, bankBranch, bankHolder, ...rest }) => rest; // eslint-disable-line no-unused-vars

function SettingsForm({ business, onSaved }) {
  const [form, setForm] = useState(business);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(withoutBank(form)) !== JSON.stringify(withoutBank(business));

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  // Binds a text input to one profile field
  const bind = (key, transform = (v) => v) => ({
    value: form[key] ?? "",
    onChange: (e) => set(key, transform(e.target.value)),
    className: "input",
  });

  // The first two digits of a GSTIN are the state code
  const setGstin = (value) => {
    const gstin = value;
    const code = gstin.slice(0, 2);
    setForm((f) => ({
      ...f,
      gstin,
      ...(GST_STATES[code] ? { stateCode: code, state: GST_STATES[code] } : {}),
    }));
  };

  const setState = (name) =>
    setForm((f) => ({ ...f, state: name, stateCode: stateCodeFor(name) || f.stateCode }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put("/auth/supplier-info", {
        ...withoutBank(form),
        invoiceStartNumber: Number(form.invoiceStartNumber) || 1,
      });
      setForm(data.supplier);
      onSaved(data.supplier);
      toast.success("Settings saved");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save your settings");
    } finally {
      setSaving(false);
    }
  };

  const knownState = STATE_OPTIONS.some((s) => s.name === form.state);

  return (
    <form onSubmit={handleSubmit} className="max-w-5xl mx-auto -mt-6 divide-y divide-slate-200">
      <ProfileCard form={form} set={set} setGstin={setGstin} bind={bind} />

      <Section title="Business address" hint="Printed under the business name. The state decides CGST + SGST or IGST.">
        <Field label="Address" wide>
          <input {...bind("address")} />
        </Field>
        <Field label="City">
          <input {...bind("city")} />
        </Field>
        <Field label="Pincode">
          <FieldInput kind="pincode" value={form.pincode} onChange={(v) => set("pincode", v)} />
        </Field>
        <Field label="State *">
          <select required value={form.state ?? ""} onChange={(e) => setState(e.target.value)} className="input">
            <option value="">Select a state</option>
            {!knownState && form.state && <option value={form.state}>{form.state}</option>}
            {STATE_OPTIONS.map((s) => <option key={s.code} value={s.name}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="GST state code" note="Filled in automatically from the state.">
          <input readOnly tabIndex={-1} value={form.state ? form.stateCode ?? "" : ""} placeholder="Choose a state" className="input bg-slate-50 font-mono text-slate-600" />
        </Field>
      </Section>

      <Section title="Bank accounts" hint="Where buyers should pay. Keep several; one can be primary, and you can pick any of them on each bill.">
        <BankAccounts />
        <Field label="UPI ID" wide note="Shows a payment QR on every unpaid invoice screen. It is not printed on the bill.">
          <FieldInput kind="upi" placeholder="shopname@bank" value={form.upiId} onChange={(v) => set("upiId", v)} />
        </Field>
      </Section>

      <Section title="Bill design" hint="How your invoices, quotations and credit notes look when printed.">
        <div className="sm:col-span-2">
          <BillDesignPicker template={form.template || "classic"} color={form.color || "blue"}
            onChange={(next) => setForm((f) => ({ ...f, ...next }))} />
        </div>
      </Section>

      <Section title="Invoice preferences" hint="Numbering and the terms printed at the foot of the bill.">
        <Field label="Number prefix" note="Up to 5 characters. Leave blank for INV-. The financial year (such as 2026-27) is added for you and numbers restart each April.">
          <input maxLength={5} placeholder="INV-" {...bind("invoicePrefix", (v) => v.toUpperCase().replace(/[^A-Z0-9-]/g, ""))} />
        </Field>
        <Field label="First number" note="To continue from your old bill book. Applies once, to the first invoice with this prefix.">
          <input type="number" min={1} max={99999} {...bind("invoiceStartNumber")} />
        </Field>
        <p className="sm:col-span-2 text-sm text-slate-600">
          A new series looks like <span className="font-mono">{nextNumberExample(form.invoicePrefix, form.invoiceStartNumber)}</span>
        </p>
        <Field label="Default terms and conditions" wide note="Leave blank to use the standard two lines shown.">
          <textarea rows={4} placeholder={defaultTerms(form.city)} {...bind("defaultTerms")} />
        </Field>
      </Section>

      <div className={`flex items-center justify-end gap-3 py-4 bg-slate-50 ${dirty ? "sticky -bottom-6" : ""}`}>
        {dirty && <span className="text-sm text-slate-500">You have unsaved changes</span>}
        <button type="submit" disabled={saving || !dirty} className="btn-primary">
          {saving ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}

export default function Settings() {
  const { business, setBusiness, refresh, error } = useBusiness();
  const can = useCan();

  // Team logins manage only their own password
  if (!can("settings")) return <AccountSettings />;

  if (error) {
    return (
      <EmptyState
        title="Could not load your business details"
        action={<button onClick={refresh} className="btn-secondary">Try again</button>}
      />
    );
  }
  if (!business) return <div className="flex justify-center py-20"><Spinner /></div>;
  return (
    <>
      <SettingsForm business={business} onSaved={setBusiness} />
      <AccountSettings />
    </>
  );
}
