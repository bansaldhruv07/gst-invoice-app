// Saved bank accounts, the default invoice series, and the business details rules.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { start } = require("./helpers");

let app;
let s;
let staff;

before(async () => {
  app = await start();
  s = await app.shop();
  const email = "till@example.com";
  await app.call("POST", "/team", { token: s.token, body: { name: "Till", email, password: "password123", role: "staff" } });
  staff = (await app.call("POST", "/auth/login", { body: { email, password: "password123" } })).data.token;
});
after(() => app.stop());

const call = (method, path, body, token = s.token) => app.call(method, path, { token, body });
const profile = async () => (await call("GET", "/auth/supplier-info")).data.supplier;
const good = { holderName: "Asha Traders", bankName: "State Bank", accountNumber: "123456789012", ifsc: "SBIN0001234" };

test("a bank account needs a bank name, an account number and a holder name", async () => {
  for (const missing of ["holderName", "bankName", "accountNumber"]) {
    const res = await call("POST", "/bank-accounts", { ...good, [missing]: "" });
    assert.equal(res.status, 400, missing);
  }
  assert.equal((await call("POST", "/bank-accounts", { ...good, accountNumber: "12AB" })).status, 400);
  assert.equal((await call("POST", "/bank-accounts", { ...good, ifsc: "bad" })).status, 400);
});

test("the first account is primary and bills use it; a second can take over; none is allowed", async () => {
  const first = await call("POST", "/bank-accounts", good);
  assert.equal(first.status, 201);
  assert.equal(first.data.accounts[0].primary, true);
  let p = await profile();
  assert.equal(p.bankAccount, "123456789012");
  assert.equal(p.bankHolder, "Asha Traders");

  assert.equal((await call("POST", "/bank-accounts", good)).status, 400, "same number twice");
  const second = await call("POST", "/bank-accounts", { ...good, bankName: "HDFC", accountNumber: "9988776655", ifsc: "hdfc0000001", primary: true });
  assert.equal(second.data.accounts.filter((a) => a.primary).length, 1);
  assert.equal(second.data.accounts[1].ifsc, "HDFC0000001");
  p = await profile();
  assert.equal(p.bankName, "HDFC");

  const [a, b] = second.data.accounts;
  const edited = await call("PUT", `/bank-accounts/${a.id}`, { branch: "Connaught Place", primary: true });
  assert.equal(edited.data.accounts.find((x) => x.id === a.id).branch, "Connaught Place");
  assert.equal((await profile()).bankName, "State Bank");

  const unset = await call("PUT", `/bank-accounts/${a.id}`, { primary: false });
  assert.equal(unset.data.accounts.some((x) => x.primary), false);
  assert.equal((await profile()).bankAccount, "", "no primary account means nothing printed");

  const gone = await call("DELETE", `/bank-accounts/${b.id}`);
  assert.equal(gone.data.accounts.length, 1);
  assert.equal((await call("DELETE", `/bank-accounts/${b.id}`)).status, 404);
});

test("the profile can no longer overwrite the bank accounts", async () => {
  await call("PUT", "/auth/supplier-info", { bankAccount: "555555555", bankName: "Sneaky" });
  assert.notEqual((await profile()).bankAccount, "555555555");
});

test("staff can see the accounts but not change them", async () => {
  assert.equal((await call("GET", "/bank-accounts", undefined, staff)).status, 200);
  assert.equal((await call("POST", "/bank-accounts", { ...good, accountNumber: "444444444" }, staff)).status, 403);
});

test("an account saved the old way appears in the list as the primary", async () => {
  const User = require("../models/User");
  const t = await app.shop();
  await User.updateOne({ email: t.owner.email }, { supplierBankName: "Old Bank", supplierBankAccount: "777777777", supplierBankIfsc: "OLDB0000001" });
  const list = (await call("GET", "/bank-accounts", undefined, t.token)).data.accounts;
  assert.equal(list.length, 1);
  assert.equal(list[0].primary, true);
  assert.equal(list[0].accountNumber, "777777777");
});

test("without a prefix, numbers run INV-2026-27/1, /2 ...", async () => {
  const t = await app.shop();
  const next = (await call("GET", "/invoices/next-number?date=2026-11-28", undefined, t.token)).data;
  assert.equal(next.prefix, "INV-2026-27/");
  const made = await call("POST", "/invoices", { buyerId: t.buyer._id, items: [t.line(1)], invoiceDate: "2026-11-28" }, t.token);
  assert.equal(made.data.invoice.invoiceNumber, "INV-2026-27/1");
});

test("the business must keep a state, and a phone number has 10 digits", async () => {
  assert.equal((await call("PUT", "/auth/supplier-info", { state: "" })).status, 400);
  assert.equal((await call("PUT", "/auth/supplier-info", { phone: "12345" })).status, 400);
  assert.equal((await call("PUT", "/auth/supplier-info", { phone: "98765 43210" })).status, 200);
});
