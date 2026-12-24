import { test } from "node:test";
import assert from "node:assert/strict";
import { amountInWords } from "../src/lib/amountInWords.js";
import { parseCsv, downloadCsv } from "../src/lib/csv.js";
import { upiLink } from "../src/lib/upi.js";

test("amounts are written in the Indian system", () => {
  assert.match(amountInWords(12345678), /One Crore Twenty Three Lakh Forty Five Thousand Six Hundred Seventy Eight/);
  assert.match(amountInWords(100000), /One Lakh/);
});

test("CSV files from spreadsheets are read, including quoted cells", () => {
  const rows = parseCsv('﻿Name;Opening Balance;Address\r\n"Verma; Sons";500;"Line 1\nLine ""2"""\r\n\r\n');
  assert.deepEqual(rows, [{ name: "Verma; Sons", openingbalance: "500", address: 'Line 1\nLine "2"' }]);
  assert.deepEqual(parseCsv("name\n"), []);
});

test("exported cells cannot run as spreadsheet formulas", async () => {
  let saved;
  globalThis.URL.createObjectURL = (blob) => {
    saved = blob;
    return "blob:test";
  };
  globalThis.URL.revokeObjectURL = () => {};
  globalThis.document = { createElement: () => ({ click() {} }) };
  downloadCsv("x.csv", [["=HYPERLINK(1)", "+1", "@x", -5, "plain"]]);
  assert.equal((await saved.text()).replace("﻿", ""), "'=HYPERLINK(1),'+1,'@x,-5,plain");
});

test("a UPI link carries the payee, amount and bill number", () => {
  assert.equal(
    upiLink({ upiId: "shop@okbank", name: "Verma & Sons", amount: 1180.5, note: "INV/1" }),
    "upi://pay?pa=shop@okbank&pn=Verma%20%26%20Sons&am=1180.50&cu=INR&tn=INV%2F1",
  );
});

test("password strength follows what is typed", async () => {
  const { passwordStrength } = await import("../src/lib/password.js");
  assert.equal(passwordStrength("").empty, true);
  assert.equal(passwordStrength("abc").label, "Too short");
  assert.equal(passwordStrength("password123").label, "Weak");
  assert.equal(passwordStrength("aaaaaaaaaa").label, "Weak");
  assert.equal(passwordStrength("shopkeeper").label, "Weak");
  assert.equal(passwordStrength("shopkeeper1").label, "Okay");
  assert.equal(passwordStrength("Shop2026kart").label, "Good");
  assert.equal(passwordStrength("Shop@2026-Kart!").label, "Strong");
  assert.match(passwordStrength("shopkeeper").tip, /number/i);
});

test("the HSN finder searches by name, by common words and by code", async () => {
  const { searchHsn, HSN_LIST } = await import("../src/lib/hsn.js");
  const { GST_RATES } = await import("../src/lib/units.js");
  assert.ok(HSN_LIST.every((row) => GST_RATES.includes(row.rate)), "every rate is one the app can bill");
  assert.ok(searchHsn("cement").some((row) => row.code === "2523"));
  assert.ok(searchHsn("atta").some((row) => row.code === "1101"), "everyday names work");
  assert.ok(searchHsn("mobile").some((row) => row.code === "8517"));
  assert.ok(searchHsn("8517").every((row) => row.code.startsWith("8517")));
  assert.ok(searchHsn("repair", "service").every((row) => row.kind === "service"));
  assert.equal(searchHsn("atta")[0].code, "1101", "the best match comes first");
  assert.equal(searchHsn("zzzzqq").length, 0);
});

test("screen texts are translated, and a missing one stays in English", async () => {
  const { translate } = await import("../src/i18n/translate.js");
  assert.equal(translate("en", "Invoices"), "Invoices");
  assert.equal(translate("hi", "Invoices"), "इनवॉइस");
  assert.equal(translate("hi", "A text nobody translated"), "A text nobody translated");
  assert.equal(translate("hi", "{n} more characters needed.", { n: 3 }), "3 अक्षर और चाहिए।");
  assert.equal(translate("en", "{plan} plan", { plan: "Pro" }), "Pro plan");
  // the password tips the meter can show all have a Hindi version
  const { passwordStrength } = await import("../src/lib/password.js");
  for (const sample of ["", "abc", "password123", "shopkeeper", "shopkeeper1", "Shop2026kart", "Shop@2026-Kart!", "Shopkeeper@@"]) {
    const s = passwordStrength(sample);
    assert.notEqual(translate("hi", s.tip, s.tipVars), s.tip.replace("{n}", s.tipVars?.n), `tip for "${sample}"`);
  }
});
