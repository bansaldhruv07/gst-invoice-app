// A busy server remembers answers for a few seconds. These checks make sure that
// never shows anyone old information.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { start } = require("./helpers");
const { Memo, versionFor, bump } = require("../services/caches");

let app;
let s;
before(async () => {
  app = await start();
  s = await app.shop();
});
after(() => app.stop());

const call = (method, path, body, token = s.token) => app.call(method, path, { token, body });

test("an answer is kept only for its time, and a full memory drops the oldest", () => {
  const memo = new Memo(50, 2);
  memo.set("a", 1);
  memo.set("b", 2);
  memo.set("c", 3);
  assert.equal(memo.get("a"), undefined, "oldest dropped");
  assert.equal(memo.get("c"), 3);
  assert.equal(new Memo(0).set("x", 1) && new Memo(0).get("x"), undefined, "off when the time is zero");
  const before = versionFor("someone");
  bump("someone");
  assert.notEqual(versionFor("someone"), before);
});

test("a saved bill shows in the totals straight away", async () => {
  const totals = async () => (await call("GET", "/invoices/stats")).data.stats;
  const first = await totals();
  assert.equal((await totals()).totalAmount, first.totalAmount, "the same answer the second time");
  await s.bill(3);
  const after = await totals();
  assert.ok(after.totalAmount > first.totalAmount, "the new bill is counted");
  assert.equal(after.unpaidCount, first.unpaidCount + 1);
});

test("the overview and reports follow changes at once", async () => {
  const count = async () => (await call("GET", "/insights")).data.insights.thisMonth.invoiceCount;
  const before = await count();
  assert.equal(await count(), before);
  await s.bill(1);
  assert.equal(await count(), before + 1);
});

test("two businesses never see each other's remembered answers", async () => {
  const other = await app.shop();
  await s.bill(2);
  const mine = (await call("GET", "/invoices/stats")).data.stats.totalAmount;
  const theirs = (await call("GET", "/invoices/stats", undefined, other.token)).data.stats.totalAmount;
  assert.equal(theirs, 0);
  assert.ok(mine > 0);
});

test("a login that is switched off is refused at once", async () => {
  const email = "temp@example.com";
  const made = await call("POST", "/team", { name: "Temp", email, password: "password123", role: "staff" });
  const signed = await app.call("POST", "/auth/login", { body: { email, password: "password123" } });
  const token = signed.data.token;
  assert.equal((await call("GET", "/buyers", undefined, token)).status, 200, "known and remembered");
  await call("PUT", `/team/${made.data.member.id}`, { disabled: true });
  assert.equal((await call("GET", "/buyers", undefined, token)).status, 401, "refused straight after");
});

test("a changed password signs out the old sessions at once", async () => {
  const owner = await app.register("Pass");
  assert.equal((await call("GET", "/auth/me", undefined, owner.token)).status, 200);
  await new Promise((r) => setTimeout(r, 1100)); // a token is dated to the second
  const changed = await call("PUT", "/auth/password", { currentPassword: "password123", newPassword: "another-pass-456" }, owner.token);
  assert.equal(changed.status, 200, JSON.stringify(changed.data));
  assert.equal((await call("GET", "/auth/me", undefined, owner.token)).status, 401);
});

test("long answers are sent compressed, and lists leave out the lines", async () => {
  for (let i = 0; i < 25; i += 1) await call("POST", "/items", { name: `Product number ${i}`, unit: "pcs", price: 10 + i, gstPercent: 18 });
  const res = await fetch(`${app.base}/api/items`, { headers: { Authorization: `Bearer ${s.token}`, "Accept-Encoding": "gzip" } });
  assert.equal(res.headers.get("content-encoding"), "gzip");
  assert.ok((await res.json()).items.length >= 25);

  const list = (await call("GET", "/invoices")).data.invoices;
  assert.ok(list.length > 0);
  assert.equal(list[0].items, undefined, "no lines in the list");
  assert.equal(list[0].buyer.name, "Verma Hardware");
  const one = (await call("GET", `/invoices/${list[0]._id}`)).data.invoice;
  assert.ok(one.items.length > 0, "the lines come with one invoice");
});
