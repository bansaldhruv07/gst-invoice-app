// Invoice numbers that fit 16 characters, the last free slot, repeated Razorpay events,
// the e-way bill number and the footer on free bills.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { start } = require("./helpers");
const { financialYear } = require("../services/invoiceNumber");
const { GST_RATES } = require("../services/gst");

let app;
let s;

before(async () => {
  app = await start();
  s = await app.shop();
});
after(() => app.stop());

const call = (method, path, body, token = s.token) => app.call(method, path, { token, body });

test("the financial year starts on 1 April in India time", () => {
  assert.equal(financialYear("2027-03-31T18:29:00Z"), "2026-27"); // 31 March, 11:59 pm in India
  assert.equal(financialYear("2027-03-31T18:30:00Z"), "2027-28"); // 1 April, midnight in India
  assert.equal(financialYear("2026-11-28"), "2026-27");
  assert.equal(financialYear("2027-01-05"), "2026-27");
});

test("old rates are still accepted for credit notes and older bills", () => {
  assert.ok(GST_RATES.includes(12) && GST_RATES.includes(28));
  assert.ok([0, 0.25, 3, 5, 18, 40].every((r) => GST_RATES.includes(r)));
});

test("a number that would pass 16 characters is written with the short year, and the series goes on", async () => {
  const t = await app.shop();
  assert.equal((await call("PUT", "/auth/supplier-info", { invoicePrefix: "abcde" }, t.token)).status, 200);
  const make = (extra = {}) =>
    call("POST", "/invoices", { buyerId: t.buyer._id, items: [t.line(1)], invoiceDate: "2026-11-28", ...extra }, t.token);

  assert.equal((await make({ invoiceNumber: "ABCDE2026-27/999" })).status, 201);
  const next = await make();
  assert.equal(next.data.invoice.invoiceNumber, "ABCDE26-27/1000");
  assert.ok(next.data.invoice.invoiceNumber.length <= 16);
  assert.equal((await make()).data.invoice.invoiceNumber, "ABCDE26-27/1001", "continues from the short form");
  const shown = await call("GET", "/invoices/next-number?date=2026-11-28", undefined, t.token);
  assert.equal(shown.data.invoiceNumber, "ABCDE26-27/1002");
  // A short number still uses the full year
  const other = await app.shop();
  const first = await call("POST", "/invoices", { buyerId: other.buyer._id, items: [other.line(1)], invoiceDate: "2026-11-28" }, other.token);
  assert.equal(first.data.invoice.invoiceNumber, "INV-2026-27/1");
});

test("a bill dated just after midnight on 1 April belongs to the new year", async () => {
  const t = await app.shop();
  const next = await call("GET", "/invoices/next-number?date=2027-04-01", undefined, t.token);
  assert.equal(next.data.invoiceNumber, "INV-2027-28/1");
});

test("quick repeated requests cannot take more than the free plan's last slot", async () => {
  const free = await app.register();
  const buyer = (await call("POST", "/buyers", { name: "B" }, free.token)).data.buyer;
  const make = () => call("POST", "/invoices", { buyerId: buyer._id, items: [s.line(1)] }, free.token);
  for (let i = 0; i < 8; i += 1) assert.equal((await make()).status, 201);

  // A request that fails does not use a slot
  assert.equal((await call("POST", "/invoices", { items: [s.line(1)] }, free.token)).status, 400);

  const results = await Promise.all(Array.from({ length: 6 }, make));
  const statuses = results.map((r) => r.status).sort();
  assert.deepEqual(statuses, [201, 201, 403, 403, 403, 403]);
  const { Invoice } = app.mongoose.models;
  assert.equal(await Invoice.countDocuments({ user: free.id }), 10);
});

test("a slot counter that fell behind catches up with the bills already made", async () => {
  const owner = await app.register();
  const buyer = (await call("POST", "/buyers", { name: "B" }, owner.token)).data.buyer;
  const make = () => call("POST", "/invoices", { buyerId: buyer._id, items: [s.line(1)] }, owner.token);
  for (let i = 0; i < 3; i += 1) assert.equal((await make()).status, 201);
  // Bills made on an unlimited plan are not counted as they happen
  await app.givePlan(owner.id, "starter");
  for (let i = 0; i < 4; i += 1) assert.equal((await make()).status, 201);
  const { Subscription, Usage } = app.mongoose.models;
  assert.equal((await Usage.findOne({ user: owner.id })).count, 3);
  await Subscription.updateMany({ user: owner.id }, { status: "expired" });
  assert.equal((await make()).status, 201);
  assert.equal((await Usage.findOne({ user: owner.id })).count, 8, "the same as the bills made");
  for (let i = 0; i < 2; i += 1) assert.equal((await make()).status, 201);
  assert.equal((await make()).status, 403);
});

test("a Razorpay event that arrives twice is applied once", async () => {
  const raw = JSON.stringify({
    event: "subscription.charged",
    payload: { subscription: { entity: { id: "sub_unknown" } }, payment: { entity: { id: "pay_1", amount: 39900, status: "captured" } } },
  });
  const sign = crypto.createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET).update(raw).digest("hex");
  const send = (id) =>
    app.call("POST", "/subscriptions/webhook", { raw, headers: { "x-razorpay-signature": sign, "x-razorpay-event-id": id } });
  const first = await send("evt_one");
  assert.deepEqual([first.status, first.data.duplicate], [200, undefined]);
  const again = await send("evt_one");
  assert.deepEqual([again.status, again.data.duplicate], [200, true]);
  assert.equal(((await send("evt_two")).data).duplicate, undefined, "another event is handled");
  const { WebhookEvent } = app.mongoose.models;
  assert.equal(await WebhookEvent.countDocuments({ eventId: "evt_one" }), 1);
});

test("an e-way bill number has 12 or 14 digits", async () => {
  const bill = (await call("POST", "/invoices", { buyerId: s.buyer._id, items: [s.line(1)] })).data.invoice;
  const save = (ewayBillNumber) => call("PUT", `/invoices/${bill._id}/compliance`, { ewayBillNumber });
  assert.equal((await save("1234567890123")).status, 400);
  assert.equal((await save("12345678901")).status, 400);
  assert.equal((await save("123456789012")).data.invoice.ewayBillNumber, "123456789012");
  assert.equal((await save("1234 5678 9012 34")).data.invoice.ewayBillNumber, "12345678901234");
  const created = await call("POST", "/invoices", { buyerId: s.buyer._id, items: [s.line(1)], ewayBillNumber: "12345678901234" });
  assert.equal(created.data.invoice.ewayBillNumber, "12345678901234");
  assert.equal((await call("POST", "/invoices", { buyerId: s.buyer._id, items: [s.line(1)], ewayBillNumber: "1234567890123" })).status, 400);
});

test("only bills of the free plan carry the MunimBook footer", async () => {
  const free = await app.register();
  assert.equal((await call("GET", "/auth/supplier-info", undefined, free.token)).data.supplier.brandFooter, true);
  assert.equal((await call("GET", "/auth/supplier-info")).data.supplier.brandFooter, false);
  await app.givePlan(free.id, "starter");
  assert.equal((await call("GET", "/auth/supplier-info", undefined, free.token)).data.supplier.brandFooter, false);
});
