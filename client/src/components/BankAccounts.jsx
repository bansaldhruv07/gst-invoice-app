// The bank accounts a business keeps, like the buyers and products lists:
// add, edit, delete. One account can be the primary one (printed on bills unless
// another is chosen); a business may also have no primary account at all.
import { useState, useEffect } from "react";
import api from "../api/axios";
import toast from "react-hot-toast";
import { Landmark, Plus, Pencil, Trash2, Star, X } from "lucide-react";
import FieldInput from "./FieldInput";
import { useBusiness } from "../context/BusinessContext";

const EMPTY = { holderName: "", bankName: "", accountNumber: "", ifsc: "", branch: "", primary: false };

function AccountForm({ initial, holderGuess, isFirst, onCancel, onSaved }) {
  const [form, setForm] = useState(initial || { ...EMPTY, holderName: holderGuess, primary: isFirst });
  const [saving, setSaving] = useState(false);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const text = (key) => ({ value: form[key] ?? "", onChange: (e) => set(key, e.target.value), className: "input" });

  const submit = async (e) => {
    // The surrounding settings form must not be submitted as well
    e.preventDefault();
    e.stopPropagation();
    setSaving(true);
    try {
      const { data } = initial?.id
        ? await api.put(`/bank-accounts/${initial.id}`, form)
        : await api.post("/bank-accounts", form);
      toast.success(initial?.id ? "Bank account updated" : "Bank account added");
      onSaved(data.accounts);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save the bank account");
    } finally {
      setSaving(false);
    }
  };

  // A nested <form> is not allowed, so this is a group that saves on its button
  const onKey = (e) => {
    if (e.key === "Enter" && e.target.tagName === "INPUT") submit(e);
  };

  return (
    <div onKeyDown={onKey} className="rounded-lg border border-brand-200 bg-brand-50/40 p-4 grid sm:grid-cols-2 gap-3">
      <label className="block sm:col-span-2">
        <span className="label">Account holder name <span className="text-red-600">*</span></span>
        <input {...text("holderName")} maxLength={100} placeholder="Name as in the bank records" />
      </label>
      <label className="block">
        <span className="label">Bank name <span className="text-red-600">*</span></span>
        <input {...text("bankName")} maxLength={100} placeholder="e.g. State Bank of India" />
      </label>
      <label className="block">
        <span className="label">Account number <span className="text-red-600">*</span></span>
        <FieldInput kind="bankAccount" value={form.accountNumber} onChange={(v) => set("accountNumber", v)} />
      </label>
      <label className="block">
        <span className="label">IFSC code</span>
        <FieldInput kind="ifsc" value={form.ifsc} onChange={(v) => set("ifsc", v)} />
      </label>
      <label className="block">
        <span className="label">Branch</span>
        <input {...text("branch")} maxLength={100} />
      </label>
      <label className="sm:col-span-2 flex items-start gap-2 text-sm">
        <input type="checkbox" checked={form.primary} onChange={(e) => set("primary", e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300" />
        <span>
          <span className="font-medium">Use as my primary account</span>
          <span className="block text-xs text-slate-500">Printed on new bills unless you pick another account. Only one account can be primary.</span>
        </span>
      </label>
      <div className="sm:col-span-2 flex gap-2 justify-end">
        <button type="button" onClick={onCancel} className="btn-secondary btn-sm">Cancel</button>
        <button type="button" onClick={submit} disabled={saving} className="btn-primary btn-sm">
          {saving ? "Saving…" : initial?.id ? "Save account" : "Add account"}
        </button>
      </div>
    </div>
  );
}

export default function BankAccounts() {
  const { business, refresh } = useBusiness();
  const [accounts, setAccounts] = useState(null);
  const [editing, setEditing] = useState(null); // an account, "new", or null
  const [failed, setFailed] = useState(false);

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    api.get("/bank-accounts")
      .then(({ data }) => { if (live) { setAccounts(data.accounts); setFailed(false); } })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [attempt]);

  // Bills read the primary account from the business profile
  const saved = (list) => {
    setAccounts(list);
    setEditing(null);
    refresh();
  };

  const makePrimary = async (account, primary) => {
    try {
      const { data } = await api.put(`/bank-accounts/${account.id}`, { primary });
      saved(data.accounts);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not change the primary account");
    }
  };

  const remove = async (account) => {
    if (!window.confirm(`Delete the ${account.bankName} account ending ${account.accountNumber.slice(-4)}? Bills already made keep their details.`)) return;
    try {
      const { data } = await api.delete(`/bank-accounts/${account.id}`);
      saved(data.accounts);
      toast.success("Bank account deleted");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not delete the bank account");
    }
  };

  if (failed) {
    return (
      <div className="sm:col-span-2 text-sm text-slate-600">
        Could not load your bank accounts. <button type="button" onClick={() => setAttempt((n) => n + 1)} className="text-brand-700 font-medium">Try again</button>
      </div>
    );
  }
  if (!accounts) return <p className="sm:col-span-2 text-sm text-slate-500">Loading bank accounts…</p>;

  const hasPrimary = accounts.some((a) => a.primary);

  return (
    <div className="sm:col-span-2 space-y-3">
      {accounts.length === 0 && editing !== "new" && (
        <div className="rounded-lg border border-dashed border-slate-300 p-5 text-center">
          <Landmark className="mx-auto h-6 w-6 text-slate-400" />
          <p className="mt-2 text-sm font-medium">No bank account added yet</p>
          <p className="text-xs text-slate-500">Add one so buyers know where to pay. You can keep several and choose one on each bill.</p>
        </div>
      )}

      {accounts.map((a) =>
        editing?.id === a.id ? (
          <AccountForm key={a.id} initial={a} onCancel={() => setEditing(null)} onSaved={saved} />
        ) : (
          <div key={a.id} className="flex flex-wrap items-start gap-3 rounded-lg border border-slate-200 bg-white p-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
              <Landmark className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                {a.bankName}
                {a.primary && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                    <Star className="h-3 w-3 fill-current" /> Primary
                  </span>
                )}
              </p>
              <p className="text-sm text-slate-600">{a.holderName}</p>
              <p className="font-mono text-sm text-slate-700">{a.accountNumber}{a.ifsc ? ` · ${a.ifsc}` : ""}</p>
              {a.branch && <p className="text-xs text-slate-500">{a.branch}</p>}
            </div>
            <div className="flex flex-wrap gap-1">
              {a.primary ? (
                <button type="button" onClick={() => makePrimary(a, false)} className="btn btn-sm text-slate-600 hover:bg-slate-100">
                  <X className="h-3.5 w-3.5" /> Not primary
                </button>
              ) : (
                <button type="button" onClick={() => makePrimary(a, true)} className="btn btn-sm text-slate-700 hover:bg-slate-100">
                  <Star className="h-3.5 w-3.5" /> Make primary
                </button>
              )}
              <button type="button" onClick={() => setEditing(a)} className="btn btn-sm text-slate-700 hover:bg-slate-100">
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
              <button type="button" onClick={() => remove(a)} className="btn btn-sm text-red-700 hover:bg-red-50">
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          </div>
        ),
      )}

      {editing === "new" ? (
        <AccountForm
          holderGuess={business?.name || ""}
          isFirst={accounts.length === 0}
          onCancel={() => setEditing(null)}
          onSaved={saved}
        />
      ) : (
        <button type="button" onClick={() => setEditing("new")} disabled={accounts.length >= 10} className="btn-primary btn-sm">
          <Plus className="h-4 w-4" /> Add bank account
        </button>
      )}

      {accounts.length > 0 && !hasPrimary && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
          No primary account. New bills will show no bank details unless you choose an account on the bill.
        </p>
      )}
    </div>
  );
}
