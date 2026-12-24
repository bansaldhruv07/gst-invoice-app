// Other charges and TCS on a bill, taking payments with TDS, and sorting the list.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { start } = require("./helpers");

let app;
let s;

before(async () => {
  app = await start();
  s = await app.shop();
});
after(() => app.stop());

const make = (body) =>
  app.call("POST", "/invoices", { token: s.token, body: { buyerId: s.buyer._id, items: [s.line(2)], ...body } });

// Two bags at ₹400 + 18% GST = ₹944. The buyer is in Delhi, the same state as the shop.
test("freight and other charges are taxed and added to the bill", async () => {
  const { data, status } = await make({
    charges: [
      { key: "freight", amount: 100, gstPercent: 18 },
      { key: "packaging", amount: 50, gstPercent: 5 },
      { key: "loading", amount: "" },
      { key: "other", name: "Handling fee", amount: 20, gstPercent: 0 },
    ],
  });
  assert.equal(status, 201);
  const i = data.invoice;
  assert.equal(i.charges.length, 3, "blank charges are left out");
  assert.equal(i.chargesTaxable, 170);
  assert.equal(i.chargesTax, 20.5);
  assert.equal(i.totalTax, 144 + 20.5);
  assert.equal(i.totalCgst + i.totalSgst, 164.5, "the tax on charges is part of CGST and SGST");
  assert.equal(i.subTotal, 800, "subTotal stays the goods only");
  assert.equal(i.grandTotal, Math.round(800 + 170 + 164.5));
  assert.equal(i.charges.find((c) => c.key === "other").name, "Handling fee");
  assert.equal(i.balanceAmount, i.grandTotal);
});

test("charges entered with GST included are worked back", async () => {
  const { data } = await make({ chargesPreference: "inclusive", charges: [{ key: "freight", amount: 118, gstPercent: 18 }] });
  assert.equal(data.invoice.chargesTaxable, 100);
  assert.equal(data.invoice.chargesTax, 18);
  assert.equal(data.invoice.grandTotal, 944 + 118);
  const none = (await make({ chargesPreference: "none", charges: [{ key: "freight", amount: 100, gstPercent: 18 }] })).data.invoice;
  assert.equal(none.chargesTax, 0);
  assert.equal(none.grandTotal, 944 + 100);
});

test("TCS is added after GST", async () => {
  const onTaxable = (await make({ tcsMode: "percent_taxable", tcsValue: 1 })).data.invoice;
  assert.equal(onTaxable.tcsAmount, 8);
  assert.equal(onTaxable.grandTotal, 952);
  const onTotal = (await make({ tcsMode: "percent_total", tcsValue: 1 })).data.invoice;
  assert.equal(onTotal.tcsAmount, 9.44);
  assert.equal(onTotal.grandTotal, Math.round(944 + 9.44));
  const flat = (await make({ tcsMode: "amount", tcsValue: 25 })).data.invoice;
  assert.equal(flat.grandTotal, 969);
  assert.equal((await make({ tcsMode: "percent_total", tcsValue: 150 })).status, 400);
  assert.equal((await make({ tcsEnabled: false, tcsMode: "amount", tcsValue: 25 })).data.invoice.tcsAmount, 0);
});

test("wrong charges are refused; a bill of supply charges no GST on them", async () => {
  assert.equal((await make({ charges: [{ key: "freight", amount: -5 }] })).status, 400);
  assert.equal((await make({ charges: [{ key: "freight", amount: 10, gstPercent: 7 }] })).status, 400);
  const supply = (await make({ invoiceType: "bill_of_supply", charges: [{ key: "freight", amount: 100, gstPercent: 18 }] })).data.invoice;
  assert.equal(supply.chargesTax, 0);
});

test("the extra details and reports include the charges", async () => {
  const t = await app.shop();
  const made = await app.call("POST", "/invoices", {
    token: t.token,
    body: {
      buyerId: t.buyer._id, items: [t.line(1)], poNumber: "PO-77", poDate: "2026-12-01", salesPerson: "Ravi",
      charges: [{ key: "freight", amount: 100, gstPercent: 18 }],
    },
  });
  const i = made.data.invoice;
  assert.equal(i.poNumber, "PO-77");
  assert.equal(i.salesPerson, "Ravi");
  assert.ok(String(i.poDate).startsWith("2026-12-01"));
  const report = await app.call("GET", "/reports/gst?from=2020-01-01&to=2030-12-31", { token: t.token });
  const text = JSON.stringify(report.data);
  assert.ok(text.includes("\"taxable\":500"), "taxable value counts the goods (400) and the freight (100)");
  assert.ok(text.includes("\"cgst\":45"), "GST on the freight is reported too: " + text.slice(0, 400));
});

// ─── Payments with TDS and the account ──────────────────────────────────────

test("TDS settles a bill without being counted as money received", async () => {
  const t = await app.shop();
  const bill = (await app.call("POST", "/invoices", { token: t.token, body: { buyerId: t.buyer._id, items: [t.line(2)] } })).data.invoice;
  assert.equal(bill.grandTotal, 944);

  const first = await app.call("POST", `/invoices/${bill._id}/payment`, {
    token: t.token, body: { amount: 800, tdsAmount: 100, mode: "bank_transfer", account: "HDFC 4321", accountId: "abc" },
  });
  assert.equal(first.status, 200);
  assert.equal(first.data.paidAmount, 800, "only the money received");
  assert.equal(first.data.balanceAmount, 44, "TDS also reduces what is due");
  assert.equal(first.data.status, "partial");
  const saved = first.data.invoice.paymentHistory[0];
  assert.equal(saved.tdsAmount, 100);
  assert.equal(saved.account, "HDFC 4321");

  const tooMuch = await app.call("POST", `/invoices/${bill._id}/payment`, { token: t.token, body: { amount: 40, tdsAmount: 10 } });
  assert.equal(tooMuch.status, 400, "payment and TDS together cannot pass the balance");
  const negative = await app.call("POST", `/invoices/${bill._id}/payment`, { token: t.token, body: { amount: 10, tdsAmount: -5 } });
  assert.equal(negative.status, 400);

  const last = await app.call("POST", `/invoices/${bill._id}/payment`, { token: t.token, body: { amount: 34, tdsAmount: 10 } });
  assert.equal(last.data.balanceAmount, 0);
  assert.equal(last.data.status, "paid");
  assert.equal(last.data.paidAmount, 834);

  // The buyer's statement shows the TDS as a credit, so the closing balance is nil
  const ledger = await app.call("GET", `/ledger/buyer/${t.buyer._id}`, { token: t.token });
  assert.equal(ledger.data.ledger.closing, 0);
  assert.ok(ledger.data.ledger.rows.some((r) => /TDS/.test(r.note) && r.credit === 100));
  const owed = await app.call("GET", "/reports/outstanding", { token: t.token });
  assert.equal(owed.data.report.receivable, 0, "nothing is outstanding any more");
});

test("marking a bill paid leaves out the TDS already taken", async () => {
  const t = await app.shop();
  const bill = (await app.call("POST", "/invoices", { token: t.token, body: { buyerId: t.buyer._id, items: [t.line(2)] } })).data.invoice;
  await app.call("POST", `/invoices/${bill._id}/payment`, { token: t.token, body: { amount: 500, tdsAmount: 44 } });
  const done = await app.call("PUT", `/invoices/${bill._id}/status`, { token: t.token, body: { status: "paid" } });
  assert.equal(done.data.invoice.balanceAmount, 0);
  assert.equal(done.data.invoice.paidAmount, 900, "500 received + 400 for the rest, not the TDS");
});

// ─── Sorting and filtering the list ─────────────────────────────────────────

test("the invoice list sorts by date and amount and filters by status", async () => {
  const t = await app.shop();
  const mk = (qty, date) => app.call("POST", "/invoices", {
    token: t.token, body: { buyerId: t.buyer._id, items: [t.line(qty)], invoiceDate: date },
  });
  const a = (await mk(1, "2026-04-10")).data.invoice; // 472
  const b = (await mk(3, "2026-05-10")).data.invoice; // 1416
  const c = (await mk(2, "2026-06-10")).data.invoice; // 944
  await app.call("PUT", `/invoices/${c._id}/status`, { token: t.token, body: { status: "cancelled" } });
  await app.call("POST", `/invoices/${a._id}/payment`, { token: t.token, body: { amount: 472 } });

  const list = async (q) => (await app.call("GET", `/invoices?${q}`, { token: t.token })).data.invoices.map((i) => i._id);
  assert.deepEqual(await list(""), [c._id, b._id, a._id], "latest invoice date first by default");
  assert.deepEqual(await list("sort=date_asc"), [a._id, b._id, c._id]);
  assert.deepEqual(await list("sort=amount_asc"), [a._id, c._id, b._id]);
  assert.deepEqual(await list("sort=amount_desc"), [b._id, c._id, a._id]);
  assert.deepEqual(await list("sort=constructor"), [c._id, b._id, a._id], "an unknown sort falls back to the default");
  assert.deepEqual(await list("status=active"), [b._id, a._id], "active leaves out cancelled bills");
  assert.deepEqual(await list("status=paid"), [a._id]);
  assert.deepEqual(await list("status=unpaid"), [b._id]);
  assert.deepEqual(await list("startDate=2026-05-01&endDate=2026-05-31"), [b._id]);
});
