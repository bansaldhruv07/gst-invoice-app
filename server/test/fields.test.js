// Details with a fixed format (mobile numbers, GSTIN, pincode ...) are checked
// the same way in the browser and on the server.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { start } = require("./helpers");
const { RULES } = require("../services/fields");

let app;
let s;
before(async () => {
  app = await start();
  s = await app.shop();
});
after(() => app.stop());

const call = (method, path, body) => app.call(method, path, { token: s.token, body });

const GOOD = {
  mobile: ["9876543210", "+91 98765 43210", "09876543210"],
  contactMobile: ["9876543210", "+971 50 123 4567"],
  phone: ["011 2345 6789", "9876543210, 01123456789"],
  email: ["a@b.co", "shop.name+bills@mail.example.com"],
  gstin: ["07ABCDE1234F1Z5", "27AAPFU0939F1ZV"],
  pan: ["ABCDE1234F"],
  pincode: ["110001", "400050"],
  stateCode: ["07", "27", "97"],
  ifsc: ["HDFC0001234", "SBIN0ABC123"],
  bankAccount: ["123456789", "123456789012345678"],
  hsn: ["72", "7214", "721490", "72149010"],
  vehicle: ["DL1LAB1234", "MH 12 AB 1234", "DL-1-LAB-1234"],
  transporterId: ["07ABCDE1234F1Z5"],
  upi: ["shop@okhdfc", "my.shop-1@ybl"],
  ewayBill: ["123456789012", "1234 5678 9012", "12345678901234", "1234 5678 9012 34"],
};
const BAD = {
  mobile: ["12345", "5876543210", "98765432101234", "abcdefghij"],
  contactMobile: ["12345", "+91 12345"],
  phone: ["12", "abc"],
  email: ["a@b", "no-at.example.com", "a b@c.com"],
  gstin: ["07ABCDE1234F1", "ABCDE1234F1Z5XX", "07abcde1234f1z5x"],
  pan: ["ABCDE12345", "1234567890"],
  pincode: ["11001", "010101", "1100011"],
  stateCode: ["00", "7", "50"],
  ifsc: ["HDFC1001234", "HDF0001234"],
  bankAccount: ["12345678", "1234567890123456789"],
  hsn: ["7", "721", "123456789"],
  vehicle: ["DL1", "***"],
  transporterId: ["12345"],
  upi: ["shop", "shop@", "@bank"],
  ewayBill: ["12345678901", "1234567890123"],
};

test("every rule accepts its examples and rejects the wrong ones", () => {
  for (const kind of Object.keys(RULES)) {
    assert.ok(GOOD[kind] && BAD[kind], `${kind} has examples`);
    for (const value of GOOD[kind]) assert.ok(RULES[kind].valid(value), `${kind}: ${value} is fine`);
    for (const value of BAD[kind]) assert.ok(!RULES[kind].valid(value), `${kind}: ${value} is wrong`);
  }
});

test("the browser applies the same rules as the server", async () => {
  const client = await import("../../client/src/lib/fields.js");
  assert.deepEqual(Object.keys(client.RULES).sort(), Object.keys(RULES).sort());
  for (const kind of Object.keys(RULES)) {
    assert.equal(client.RULES[kind].message, RULES[kind].message, `${kind}: same message`);
    for (const value of [...GOOD[kind], ...BAD[kind], "", " "]) {
      assert.equal(client.RULES[kind].valid(value), RULES[kind].valid(value), `${kind}: "${value}"`);
    }
    // What is typed is cleaned, and a clean good value stays as it is
    for (const value of GOOD[kind]) {
      const cleaned = client.RULES[kind].clean(value);
      if (!["mobile", "contactMobile", "phone", "vehicle", "ewayBill"].includes(kind)) assert.equal(cleaned, value);
    }
  }
  assert.equal(client.fieldError("gstin", ""), "", "empty is left to 'required'");
  assert.ok(client.fieldError("gstin", "123"));
  assert.match(client.firstFieldError([["pincode", "110001"], ["pan", "bad", "PAN"]]), /^PAN: /);
});

test("a buyer with a wrong detail is refused with a reason", async () => {
  for (const [field, value, kind] of [["mobile", "12345", "mobile"], ["pincode", "123", "pincode"], ["email", "nope", "email"], ["gstin", "07AB", "gstin"]]) {
    const res = await call("POST", "/buyers", { name: "Wrong Detail", state: "Delhi", [field]: value });
    assert.equal(res.status, 400, `${field}: ${JSON.stringify(res.data)}`);
    if (kind !== "gstin") assert.ok(JSON.stringify(res.data).includes(RULES[kind === "mobile" ? "contactMobile" : kind].message), field);
  }
  const ok = await call("POST", "/buyers", {
    name: "Right Details", state: "Delhi", mobile: "9876543210", pincode: "110001", email: "a@b.co", gstin: "07ABCDE1234F1Z5",
  });
  assert.equal(ok.status, 201, JSON.stringify(ok.data));
});

test("sellers and products are checked too", async () => {
  const seller = await call("POST", "/sellers", { name: "Wrong Seller", state: "Delhi", gstin: "123" });
  assert.equal(seller.status, 400);
  const item = await call("POST", "/items", { name: "Wrong Item", unit: "pcs", price: 10, gstPercent: 18, hsn: "7" });
  assert.equal(item.status, 400);
  const fine = await call("POST", "/items", { name: "Right Item", unit: "pcs", price: 10, gstPercent: 18, hsn: "7214" });
  assert.equal(fine.status, 201, JSON.stringify(fine.data));
});

test("the business details refuse a wrong detail, and keep an older value that was not changed", async () => {
  const bad = await call("PUT", "/auth/supplier-info", { pincode: "12" });
  assert.equal(bad.status, 400);
  assert.ok(JSON.stringify(bad.data).includes(RULES.pincode.message));

  // An older value that does not match the rule is stored by the database directly
  const { User } = app.mongoose.models;
  await User.updateOne({ _id: s.owner.id }, { supplierGstin: "OLD-STYLE-GSTIN", supplierPan: "OLDPAN" });
  const same = await call("PUT", "/auth/supplier-info", { gstin: "OLD-STYLE-GSTIN", name: "Renamed Shop" });
  assert.equal(same.status, 200, JSON.stringify(same.data));
  const changed = await call("PUT", "/auth/supplier-info", { gstin: "OLD-STYLE-GSTIN-2" });
  assert.equal(changed.status, 400, "a changed value must follow the rule");
  const fixed = await call("PUT", "/auth/supplier-info", { gstin: "07abcde1234f1z5", pan: "abcde1234f" });
  assert.equal(fixed.status, 200, JSON.stringify(fixed.data));
  const saved = (await User.findById(s.owner.id).lean());
  assert.equal(saved.supplierGstin, "07ABCDE1234F1Z5", "saved in capitals");
  assert.equal(saved.supplierPan, "ABCDE1234F");
});

test("transport details on a bill are checked", async () => {
  const base = { buyerId: s.buyer._id, items: [s.line(1)] };
  const wrong = await call("POST", "/invoices", { ...base, vehicleNumber: "1", ewayBillNumber: "123" });
  assert.equal(wrong.status, 400, JSON.stringify(wrong.data));
  const right = await call("POST", "/invoices", { ...base, vehicleNumber: "DL1LAB1234", ewayBillNumber: "123456789012", transporterId: "07ABCDE1234F1Z5" });
  assert.equal(right.status, 201, JSON.stringify(right.data));
});
