// Every bill design draws every kind of bill, and the free bill maker's totals.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { jsPDF } from "jspdf";
import { registerFonts } from "../src/lib/invoiceLayout.js";
import { renderBill } from "../src/lib/renderBill.js";
import { TEMPLATES, COLORS } from "../src/lib/billDesigns.js";
import { SELLER, sampleInvoice } from "../src/lib/sampleBill.js";
import { blankForm, sampleForm, buildGuestBill, missingFrom } from "../src/lib/guestBill.js";
import { priceOf, perDay, planPoints } from "../src/lib/pricing.js";

const font = (file) => fs.readFileSync(new URL(`../src/assets/fonts/${file}`, import.meta.url)).toString("base64");
const fonts = { regular: font("DejaVuSans.ttf"), bold: font("DejaVuSans-Bold.ttf") };

function draw(options) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  registerFonts(doc, fonts);
  const written = [];
  const text = doc.text.bind(doc);
  doc.text = (value, ...rest) => {
    written.push(String(value));
    return text(value, ...rest);
  };
  renderBill(doc, { supplier: SELLER, ...options });
  return { pages: doc.getNumberOfPages(), text: written.join("\n") };
}

for (const { id } of TEMPLATES) {
  test(`${id}: one page holds a short bill with its tax and total`, () => {
    const { pages, text } = draw({ template: id, color: "green", invoice: sampleInvoice() });
    assert.equal(pages, 1);
    for (const expected of ["SHS2026-27/142", "Verma Constructions", "Tile Adhesive 20 kg", "35069190", "₹10,939.00", SELLER.name]) {
      assert.ok(text.includes(expected), `${expected} is printed`);
    }
    assert.match(text, /CGST/);
  });

  test(`${id}: a long bill runs over pages, once for each copy`, () => {
    const base = sampleInvoice();
    const invoice = { ...base, items: Array.from({ length: 60 }, (_, i) => ({ ...base.items[0], name: `Product ${i + 1}` })) };
    const one = draw({ template: id, invoice });
    assert.ok(one.pages > 1);
    assert.ok(one.text.includes("Product 60"));
    const two = draw({ template: id, invoice: { ...invoice, printCopies: ["recipient", "transporter"] } });
    assert.equal(two.pages, one.pages * 2);
  });

  test(`${id}: freight, TCS and the order details are printed and the page still fits`, () => {
    const base = sampleInvoice();
    const freight = { key: "freight", name: "", amount: 100, gstPercent: 18, taxable: 100, gstAmount: 18, cgstAmount: 9, sgstAmount: 9, igstAmount: 0, totalAmount: 118 };
    const invoice = {
      ...base, charges: [freight], chargesTaxable: 100, tcsAmount: 50, grandTotal: base.grandTotal + 118 + 50 - 100,
      discountAmount: 100, poNumber: "PO-4471", salesPerson: "Ravi",
    };
    const { pages, text } = draw({ template: id, invoice });
    assert.equal(pages, 1);
    assert.match(text, /TCS/);
    assert.match(text, /Other Charges|Freight/i);
    assert.ok(text.includes("PO-4471"), "the PO number is printed");
    assert.ok(text.includes("Ravi"), "the sales person is printed");
  });

  test(`${id}: bill of supply, inter-state sale and a different heading`, () => {
    const base = sampleInvoice();
    const supply = draw({ template: id, invoice: { ...base, invoiceType: "bill_of_supply", consigneeMode: "none", showBankDetails: false } });
    assert.match(supply.text, /BILL OF SUPPLY/);
    const igst = draw({ template: id, invoice: { ...base, taxType: "igst" } });
    assert.match(igst.text, /IGST/);
    const quote = draw({
      template: id, invoice: base, title: "QUOTATION",
      meta: () => ({ left: [["Quotation No.", "QT-9"]], right: [["Place of Supply", "Delhi"]] }),
    });
    assert.match(quote.text, /QUOTATION/);
    assert.ok(quote.text.includes("QT-9"));
  });
}

test("every colour works", () => {
  for (const { id } of COLORS) assert.equal(draw({ template: "modern", color: id, invoice: sampleInvoice() }).pages, 1);
});

test("the free bill maker works out tax from the two states", () => {
  const form = sampleForm("2026-11-28");
  assert.equal(missingFrom(form), "");
  const local = buildGuestBill(form).invoice;
  assert.deepEqual([local.taxType, local.grandTotal, local.items[0].cgstPercent], ["cgst_sgst", 10939, 9]);
  const away = buildGuestBill({ ...form, buyer: { ...form.buyer, gstin: "", state: "Haryana" } }).invoice;
  assert.deepEqual([away.taxType, away.items[0].igstPercent, away.items[0].cgstAmount], ["igst", 18, 0]);
  const supply = buildGuestBill({ ...form, billOfSupply: true }).invoice;
  assert.equal(supply.grandTotal, 9270);
});

test("the free bill maker has the details of a full bill", () => {
  const form = sampleForm("2026-11-28");
  const plain = buildGuestBill(form).invoice;
  const full = buildGuestBill({
    ...form, discountType: "percent", discountValue: "10", vehicleNumber: "DL1LAB1234", ewayBillNumber: "123456789012",
    dueDate: "2026-12-13", copies: ["recipient", "transporter"],
  }).invoice;
  assert.ok(full.discountAmount > 0 && full.grandTotal < plain.grandTotal, "the discount is taken off");
  assert.deepEqual([full.vehicleNumber, full.ewayBillNumber, full.printCopies.length], ["DL1LAB1234", "123456789012", 2]);
  assert.ok(plain.terms.includes("Goods once sold"), "the sample has terms");
  const drawn = draw({ template: "modern", invoice: full, supplier: buildGuestBill(form).supplier });
  assert.equal(drawn.pages, 2, "two copies, two pages");
  assert.match(missingFrom({ ...form, vehicleNumber: "1" }), /Vehicle number/);
  assert.match(missingFrom({ ...form, discountType: "percent", discountValue: "150" }), /100%/);
});

test("the free bill maker says what is missing", () => {
  const form = blankForm("2026-11-28");
  assert.match(missingFrom(form), /business name/);
  const named = { ...form, seller: { ...form.seller, name: "A" }, buyer: { ...form.buyer, name: "B" } };
  assert.match(missingFrom(named), /at least one product/);
  assert.match(missingFrom({ ...named, lines: [{ ...form.lines[0], name: "Cement" }] }), /rate/);
  assert.equal(draw({ template: "classic", invoice: buildGuestBill(form).invoice, supplier: buildGuestBill(form).supplier }).pages, 1);
});

test("discounts shown on plans are never overstated", () => {
  const plan = { price: 499, listPrice: 699, yearlyPrice: 4999 };
  assert.deepEqual(priceOf(plan, "monthly"), { amount: 499, before: 699, saving: 200, percent: 28, perMonth: 499 });
  assert.deepEqual(priceOf(plan, "yearly"), { amount: 4999, before: 5988, saving: 989, percent: 16, perMonth: 417 });
  assert.equal(priceOf({ price: 0, listPrice: 0, yearlyPrice: 0 }, "yearly").percent, 0);
});

test("plan cards show what each plan includes, and the price per day", () => {
  const free = { name: "free", price: 0, listPrice: 0, yearlyPrice: 0, limits: { invoicesPerMonth: 10, invoicesTotal: true, buyers: 10, items: 10, workers: 0 }, features: {} };
  const starter = { name: "starter", price: 399, listPrice: 599, yearlyPrice: 3999, limits: { invoicesPerMonth: -1, buyers: -1, items: -1, workers: 0 }, features: { accountantLogin: true } };
  const pro = { name: "growth", price: 499, listPrice: 799, yearlyPrice: 4999, limits: { invoicesPerMonth: -1, buyers: -1, items: -1, workers: -1 }, features: { multiUser: true, accountantLogin: true } };
  assert.deepEqual(planPoints(free).map(([t, ok]) => [t, Boolean(ok)]), [
    ["10 invoices in all", true], ["10 buyers", true], ["10 products", true], ["1 login for your accountant", false], ["Attendance and wages", false],
  ]);
  assert.deepEqual(planPoints(starter).map(([t, ok]) => [t, Boolean(ok)]), [
    ["Unlimited invoices", true], ["Unlimited buyers", true], ["Unlimited products", true], ["1 login for your accountant", true], ["Attendance and wages", false],
  ]);
  const proPoints = planPoints(pro).map(([t]) => t);
  assert.deepEqual(proPoints, ["Everything in Starter, plus:", "Staff and accountant logins (up to 10)", "Attendance, wages and overtime", "Activity log: who did what"]);
  // 499 a month is 17 rupees a day, rounded up; a year of 4999 is 14 a day
  assert.deepEqual([perDay(pro, "monthly"), perDay(pro, "yearly"), perDay(starter, "monthly")], [17, 14, 14]);
  assert.deepEqual(priceOf(pro, "yearly"), { amount: 4999, before: 5988, saving: 989, percent: 16, perMonth: 417 });
});
