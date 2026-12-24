import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { X, Plus } from "lucide-react";
import api from "../api/axios";
import { money, shortDate } from "../lib/format";

const MODES = [
  ["cash", "Cash"],
  ["upi", "UPI"],
  ["bank_transfer", "Net Banking"],
  ["cheque", "Cheque"],
  ["card", "Card"],
  ["other", "Other"],
];

const CASH = "cash";
const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
};

// Records money received on an invoice (with the buyer's details, the account it
// went to and any TDS the buyer deducted), or money paid against a purchase bill.
export default function PaymentModal({ title, endpoint, balance, invoice, onClose, onSuccess }) {
  const receipt = Boolean(invoice);
  const buyerId = invoice?.buyer?._id || (typeof invoice?.buyer === "string" ? invoice.buyer : "");
  const [form, setForm] = useState({
    amount: balance || "",
    date: new Date().toISOString().split("T")[0],
    mode: receipt ? "cash" : "upi",
    note: "",
    tds: "",
  });
  const [applyTds, setApplyTds] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [accounts, setAccounts] = useState([]);
  const [account, setAccount] = useState(CASH);
  const [accountTouched, setAccountTouched] = useState(false);
  const [partyBalance, setPartyBalance] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // The saved bank accounts and what this buyer owes in all (both are nice to have)
  useEffect(() => {
    if (!receipt) return undefined;
    let live = true;
    api.get("/bank-accounts").then(({ data }) => live && setAccounts(data.accounts || [])).catch(() => {});
    if (buyerId) {
      api.get(`/ledger/buyer/${buyerId}/context`)
        .then(({ data }) => live && setPartyBalance(data.outstanding))
        .catch(() => {});
    }
    return () => { live = false; };
  }, [receipt, buyerId]);

  const primary = accounts.find((a) => a.primary) || accounts[0];
  // Cash goes to "Cash in hand"; other modes to the main bank account until a choice is made
  const pickMode = (mode) => {
    setForm((f) => ({ ...f, mode }));
    if (!accountTouched) setAccount(mode === "cash" || !primary ? CASH : primary.id);
  };

  const amount = num(form.amount);
  const tds = applyTds ? num(form.tds) : 0;
  const settled = Math.round((amount + tds) * 100) / 100;
  const newBalance = partyBalance === null ? null : Math.max(0, Math.round((partyBalance - settled) * 100) / 100);

  const submit = async (e) => {
    e.preventDefault();
    if (!amount) return toast.error("Enter an amount");
    if (settled > balance + 0.001) return toast.error(`The balance is only ${money(balance)}`);
    const chosen = accounts.find((a) => a.id === account);
    const body = { date: form.date, mode: form.mode, note: form.note, amount };
    if (receipt) {
      body.tdsAmount = tds;
      body.account = chosen ? `${chosen.bankName} ${chosen.accountNumber.slice(-4)}` : "Cash in hand";
      body.accountId = chosen ? chosen.id : "";
    }
    setSaving(true);
    try {
      await api.post(endpoint, body);
      toast.success(receipt ? "Receipt saved" : "Payment recorded");
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not record the payment");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="!m-0 fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/40">
      <form
        onSubmit={submit}
        role="dialog"
        aria-label={title}
        className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[92vh] flex flex-col"
      >
        <div className="card-head">
          <div>
            <h2 className="text-base font-semibold">{receipt ? "Record Payment" : title}</h2>
            {receipt ? (
              <p className="text-sm text-slate-500">
                Invoice {invoice.invoiceNumber} · {shortDate(invoice.invoiceDate)}
              </p>
            ) : (
              <p className="text-sm text-slate-500">Balance {money(balance)}</p>
            )}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {receipt && (
            <div className="rounded-xl bg-blue-50 border border-blue-100 px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 truncate">{invoice.buyer?.name || "Buyer"}</p>
                <p className="text-xs text-slate-500">Due on this invoice {money(balance)}</p>
              </div>
              {partyBalance !== null && (
                <div className="text-right shrink-0">
                  <p className="text-xs text-slate-500">Current party balance</p>
                  <p className="font-semibold text-blue-700">{money(partyBalance)}</p>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <label>
              <span className="label">{receipt ? "Amount Collected (₹)" : "Amount (₹)"}</span>
              <input autoFocus type="number" min="0.01" step="0.01" max={balance} value={form.amount} onChange={set("amount")} className="input" />
            </label>
            <label>
              <span className="label">Date</span>
              <input type="date" value={form.date} onChange={set("date")} className="input" />
            </label>
          </div>

          <div>
            <span className="label">Payment mode</span>
            <div className="flex gap-2 overflow-x-auto pb-1" role="radiogroup" aria-label="Payment mode">
              {MODES.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={form.mode === value}
                  onClick={() => pickMode(value)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full border text-sm font-medium transition-colors ${
                    form.mode === value
                      ? "bg-blue-600 border-blue-600 text-white"
                      : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {receipt && (
            <label className="block">
              <span className="label">Account</span>
              <select value={account} onChange={(e) => { setAccount(e.target.value); setAccountTouched(true); }} className="input">
                <option value={CASH}>Cash in hand</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.bankName} · ••••{a.accountNumber.slice(-4)}
                  </option>
                ))}
              </select>
            </label>
          )}

          {receipt && (
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input type="checkbox" checked={applyTds} onChange={(e) => setApplyTds(e.target.checked)} className="w-4 h-4 accent-blue-600" />
                Apply TDS
              </label>
              {applyTds && (
                <label className="block mt-2">
                  <span className="label">TDS deducted by the buyer (₹)</span>
                  <input type="number" min="0" step="0.01" value={form.tds} onChange={set("tds")} className="input" placeholder="0.00" />
                </label>
              )}
            </div>
          )}

          {receipt && (
            <dl className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-sm">
              <div className="flex justify-between px-4 py-2"><dt className="text-slate-500">Payment Against Invoice</dt><dd className="font-medium">{money(settled)}</dd></div>
              <div className="flex justify-between px-4 py-2"><dt className="text-slate-500">Total Payment</dt><dd className="font-medium">{money(amount)}</dd></div>
              {applyTds && <div className="flex justify-between px-4 py-2"><dt className="text-slate-500">TDS Amount</dt><dd className="font-medium">{money(tds)}</dd></div>}
              {newBalance !== null && (
                <div className="flex justify-between px-4 py-2 bg-slate-50 rounded-b-xl"><dt className="font-medium text-slate-700">New Party Balance</dt><dd className="font-semibold text-blue-700">{money(newBalance)}</dd></div>
              )}
            </dl>
          )}

          {showNote || !receipt ? (
            <label className="block">
              <span className="label">{receipt ? "Notes / Remarks" : "Note (optional)"}</span>
              <input value={form.note} onChange={set("note")} placeholder="UPI reference or cheque number" className="input" />
            </label>
          ) : (
            <button type="button" onClick={() => setShowNote(true)} className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700">
              <Plus className="w-4 h-4" /> Add Notes / Remarks
            </button>
          )}
        </div>

        <div className="flex justify-end gap-2 px-5 py-3 border-t border-slate-200">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Saving…" : receipt ? "Save Receipt" : "Record payment"}
          </button>
        </div>
      </form>
    </div>
  );
}
