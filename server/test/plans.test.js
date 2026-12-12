// The three plans: automatic monthly payment, the accountant login, test accounts.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

// Razorpay is replaced by a stand-in that remembers what it is asked for
const made = { plans: [], subscriptions: new Map(), cancelled: [] };
class FakeRazorpay {
  constructor() {
    this.orders = { create: async (order) => ({ id: "order_1", ...order }) };
    this.plans = {
      create: async (plan) => {
        const created = { id: `plan_${made.plans.length + 1}`, ...plan };
        made.plans.push(created);
        return created;
      },
    };
    this.subscriptions = {
      create: async (body) => {
        const created = { id: `sub_${made.subscriptions.size + 1}`, ...body };
        made.subscriptions.set(created.id, created);
        return created;
      },
      fetch: async (id) => made.subscriptions.get(id),
      cancel: async (id) => made.cancelled.push(id),
    };
  }
}
const razorpayPath = require.resolve("razorpay");
require.cache[razorpayPath] = { id: razorpayPath, filename: razorpayPath, loaded: true, exports: FakeRazorpay };

const { start } = require("./helpers");
let app;
before(async () => {
  app = await start();
  process.env.RAZORPAY_KEY_ID = "rzp_test_standin";
  process.env.RAZORPAY_KEY_SECRET = "standin-secret";
});
after(async () => {
  process.env.RAZORPAY_KEY_ID = "";
  process.env.RAZORPAY_KEY_SECRET = "";
  process.env.COMPED_ACCOUNTS = "";
  await app.stop();
});

const sign = (text, secret = "standin-secret") => crypto.createHmac("sha256", secret).update(text).digest("hex");
const planNamed = async (name) => (await app.call("GET", "/subscriptions/plans")).data.plans.find((p) => p.name === name);

test("a month is paid by automatic debit, and the Razorpay plan is made once", async () => {
  const owner = await app.register();
  const pro = await planNamed("growth");
  const order = async () =>
    (await app.call("POST", "/subscriptions/create-order", { token: owner.token, body: { planId: pro._id, period: "monthly" } })).data;

  const first = await order();
  assert.deepEqual([first.type, first.autoRenew], ["subscription", true]);
  assert.equal(made.plans.length, 1);
  assert.deepEqual([made.plans[0].period, made.plans[0].item.amount], ["monthly", 49900]);
  assert.equal(made.subscriptions.get(first.subscriptionId).total_count, 120, "it runs until cancelled");

  await order();
  assert.equal(made.plans.length, 1, "the same Razorpay plan is used again");

  // After the first debit the plan switches on
  made.subscriptions.get(first.subscriptionId).notes.userId = owner.id;
  made.subscriptions.get(first.subscriptionId).plan_id = made.plans[0].id;
  const paymentId = "pay_auto_1";
  const verified = await app.call("POST", "/subscriptions/verify-payment", {
    token: owner.token,
    body: {
      razorpay_subscription_id: first.subscriptionId, razorpay_payment_id: paymentId,
      razorpay_signature: sign(`${paymentId}|${first.subscriptionId}`),
    },
  });
  assert.equal(verified.status, 200, JSON.stringify(verified.data));
  assert.equal(verified.data.subscription.razorpaySubscriptionId, first.subscriptionId);
  assert.equal((await app.call("GET", "/subscriptions/me", { token: owner.token })).data.plan.displayName, "Pro");

  // The next month's debit arrives by webhook and extends the plan once
  const event = (id) => JSON.stringify({
    event: "subscription.charged",
    payload: { subscription: { entity: { id: first.subscriptionId } }, payment: { entity: { id, amount: 49900, status: "captured" } } },
  });
  const hook = (raw) => app.call("POST", "/subscriptions/webhook", { raw, headers: { "x-razorpay-signature": sign(raw, "webhook-secret") } });
  assert.equal((await hook(event("pay_auto_2"))).status, 200);
  assert.equal((await hook(event("pay_auto_2"))).status, 200);
  const sub = await app.mongoose.models.Subscription.findOne({ user: owner.id });
  assert.deepEqual(sub.payments.map((p) => p.razorpayPaymentId), ["pay_auto_1", "pay_auto_2"]);

  // Cancelling stops the automatic debit
  const cancelled = await app.call("POST", "/subscriptions/cancel", { token: owner.token });
  assert.equal(cancelled.status, 200);
  assert.ok(made.cancelled.includes(first.subscriptionId));

  // A new price needs a new Razorpay plan
  await app.mongoose.models.Plan.updateOne({ name: "growth" }, { price: 549 });
  made.plans.length = 0;
  const repriced = await app.call("POST", "/subscriptions/create-order", { token: owner.token, body: { planId: pro._id, period: "monthly" } });
  assert.equal(repriced.status, 200);
  assert.equal(made.plans[0].item.amount, 54900);
  await app.mongoose.models.Plan.updateOne({ name: "growth" }, { price: 499, razorpayPlanId: "", razorpayPlanAmount: 0 });
});

test("a year is one payment and does not set up automatic debit", async () => {
  const owner = await app.register();
  const starter = await planNamed("starter");
  const before = made.subscriptions.size;
  const year = (await app.call("POST", "/subscriptions/create-order", { token: owner.token, body: { planId: starter._id, period: "yearly" } })).data;
  assert.deepEqual([year.type, year.amount], ["order", 399900]);
  assert.equal(made.subscriptions.size, before);
});

test("Starter has one login, for the accountant; Pro has staff and accountants", async () => {
  const owner = await app.register();
  await app.givePlan(owner.id, "starter");
  const add = (role, email) => app.call("POST", "/team", {
    token: owner.token, body: { name: "Person", email, password: "password123", role },
  });
  const staff = await add("staff", "staff@example.com");
  assert.equal(staff.status, 400);
  assert.match(staff.data.message, /one login, for your accountant/);
  const ca = await add("accountant", "ca@example.com");
  assert.equal(ca.status, 201, JSON.stringify(ca.data));
  const second = await add("accountant", "ca2@example.com");
  assert.equal(second.status, 400);
  assert.match(second.data.message, /one login/);
  const list = (await app.call("GET", "/team", { token: owner.token })).data;
  assert.deepEqual([list.allowed, list.limit, list.roles], [true, 1, ["accountant"]]);

  // The accountant signs in and can read
  const login = await app.call("POST", "/auth/login", { body: { email: "ca@example.com", password: "password123" } });
  assert.equal(login.status, 200);
  assert.equal((await app.call("GET", "/invoices", { token: login.data.token })).status, 200);
  // ...but cannot be turned into staff on Starter
  assert.equal((await app.call("PUT", `/team/${ca.data.member.id}`, { token: owner.token, body: { role: "staff" } })).status, 400);

  // Free has none
  const free = await app.register();
  assert.equal((await app.call("POST", "/team", { token: free.token, body: { name: "P", email: "p@example.com", password: "password123", role: "accountant" } })).status, 403);

  // Pro: staff too
  await app.givePlan(owner.id, "growth");
  assert.equal((await add("staff", "staff@example.com")).status, 201);
  assert.deepEqual((await app.call("GET", "/team", { token: owner.token })).data.roles, ["staff", "accountant"]);
});

test("Starter has unlimited bills but no attendance", async () => {
  const owner = await app.register();
  await app.givePlan(owner.id, "starter");
  const refused = await app.call("POST", "/workers", { token: owner.token, body: { name: "Worker", joinedOn: "2026-01-01" } });
  assert.deepEqual([refused.status, refused.data.upgrade], [403, true]);
  const buyers = [];
  for (let i = 0; i < 12; i += 1) buyers.push((await app.call("POST", "/buyers", { token: owner.token, body: { name: `Buyer ${i}` } })).status);
  assert.ok(buyers.every((s) => s === 201), "more than the free plan's 10 buyers");
});

test("a test account is given its plan without paying", async () => {
  const owner = await app.register();
  const email = owner.email;
  assert.equal((await app.call("GET", "/subscriptions/me", { token: owner.token })).data.plan.name, "free");
  const worker = () => app.call("POST", "/workers", { token: owner.token, body: { name: "Worker", joinedOn: "2026-01-01" } });
  assert.equal((await worker()).status, 403);

  process.env.COMPED_ACCOUNTS = `Someone@else.com:starter, ${email.toUpperCase()}:growth`;
  // Remembered plan answers are forgotten when a plan changes; a restart does the same
  require("../services/caches").forgetAll?.();
  const me = (await app.call("GET", "/subscriptions/me", { token: owner.token })).data;
  assert.equal(me.plan.displayName, "Pro");
  assert.equal((await worker()).status, 201);
  const { compedPlan } = require("../services/comped");
  assert.equal(compedPlan("nobody@example.com", process.env.COMPED_ACCOUNTS), "");
  assert.equal(compedPlan("someone@else.com", process.env.COMPED_ACCOUNTS), "starter");
  assert.equal(compedPlan(email, `${email}`), "growth", "a bare email gets the top plan");
  process.env.COMPED_ACCOUNTS = "";
});
