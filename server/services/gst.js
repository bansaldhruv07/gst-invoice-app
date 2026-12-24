// GST arithmetic for invoices, quotations and credit notes.
// The browser previews the same rules in client/src/lib/gst.js; the tests check
// that both give the same answers.
const mongoose = require("mongoose");
const { round2, sum, BadRequest } = require("./common");

const GST_RATES = [0, 0.25, 3, 5, 12, 18, 28, 40];

// Supplies to SEZ units and outside India are inter-state, whatever the address
const ALWAYS_IGST = ["sez", "overseas"];

const taxTypeFor = (supplierStateCode, buyerStateCode, gstTreatment) =>
  ALWAYS_IGST.includes(gstTreatment) || (buyerStateCode && buyerStateCode !== supplierStateCode)
    ? "igst"
    : "cgst_sgst";

const choice = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);

function cleanLines(items, { billOfSupply = false } = {}) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new BadRequest("Add at least one item");
  }
  if (items.length > 500) throw new BadRequest("An invoice can have up to 500 items");

  return items.map((line, i) => {
    const name = String(line?.name || "").trim();
    const quantity = Number(line?.quantity);
    const rate = Number(line?.rate);
    // A bill of supply does not charge tax
    const gstPercent = billOfSupply ? 0 : Number(line?.gstPercent) || 0;
    const discountValue = Number(line?.discountValue) || 0;
    const cessValue = billOfSupply ? 0 : Number(line?.cessValue) || 0;

    if (!name) throw new BadRequest(`Item ${i + 1} needs a name`);
    if (!(quantity > 0)) throw new BadRequest(`Enter a quantity for ${name}`);
    if (!(rate >= 0)) throw new BadRequest(`Enter a rate for ${name}`);
    if (!GST_RATES.includes(gstPercent)) throw new BadRequest(`GST rate for ${name} is not valid`);
    if (discountValue < 0) throw new BadRequest(`Discount for ${name} cannot be negative`);
    if (cessValue < 0) throw new BadRequest(`CESS for ${name} cannot be negative`);

    return {
      item: mongoose.isValidObjectId(line.item) ? line.item : null,
      name,
      description: String(line.description || "").trim().slice(0, 300),
      hsn: String(line.hsn || "").trim(),
      unit: String(line.unit || "pcs"),
      quantity,
      rate,
      gstPercent,
      // Blank follows the document's setting
      taxMode: choice(line.taxMode, ["exclusive", "inclusive"], ""),
      discountType: choice(line.discountType, ["percent", "amount"], "percent"),
      discountValue,
      cessType: choice(line.cessType, ["percent", "amount"], "percent"),
      cessValue,
    };
  });
}

// The discount comes off quantity × rate. "inclusive" means the rate already
// contains GST and CESS; "exclusive" means they are added on top.
function calculateLine(line, taxType, documentTaxMode = "exclusive") {
  const mode = line.taxMode || documentTaxMode;
  const gross = line.rate * line.quantity;
  const discount = line.discountType === "amount" ? line.discountValue : (gross * line.discountValue) / 100;
  if (discount > gross + 0.001) throw new BadRequest(`Discount for ${line.name} is more than its value`);
  const net = gross - discount;
  const cessRate = line.cessType === "amount" ? 0 : line.cessValue;
  const cessFixed = line.cessType === "amount" ? line.cessValue : 0;

  let taxable = net;
  let gst = (net * line.gstPercent) / 100;
  let cess = (net * cessRate) / 100 + cessFixed;
  if (mode === "inclusive") {
    if (cessFixed > net + 0.001) throw new BadRequest(`CESS for ${line.name} is more than its price`);
    taxable = (net - cessFixed) / (1 + (line.gstPercent + cessRate) / 100);
    cess = (taxable * cessRate) / 100 + cessFixed;
    gst = line.gstPercent ? net - taxable - cess : 0;
  }
  const taxableAmount = round2(taxable);
  const gstAmount = round2(gst);
  const cessAmount = round2(cess);
  const split = taxType === "cgst_sgst";

  return {
    ...line,
    taxMode: mode,
    discountAmount: round2(discount),
    taxableAmount,
    cgstPercent: split ? line.gstPercent / 2 : 0,
    cgstAmount: split ? round2(gstAmount / 2) : 0,
    sgstPercent: split ? line.gstPercent / 2 : 0,
    sgstAmount: split ? round2(gstAmount / 2) : 0,
    igstPercent: split ? 0 : line.gstPercent,
    igstAmount: split ? 0 : gstAmount,
    cessAmount,
    totalAmount: round2(taxableAmount + gstAmount + cessAmount),
  };
}

// ─── Other charges (freight, insurance, loading, packaging, other) and TCS ───
const CHARGE_LABELS = {
  freight: "Freight Charge",
  insurance: "Insurance Charge",
  loading: "Loading Charge",
  packaging: "Packaging Charge",
  other: "Other Charge",
};
const CHARGE_PREFERENCES = ["exclusive", "inclusive", "none"];
const TCS_MODES = ["percent_taxable", "percent_total", "amount"];

// Charges left blank or at 0 are ignored; the rest must be sensible
function cleanCharges(raw, { billOfSupply = false } = {}) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const charge of raw) {
    const key = charge?.key;
    if (!CHARGE_LABELS[key] || seen.has(key)) continue;
    const entered = charge.amount === "" || charge.amount == null ? 0 : Number(charge.amount);
    if (!Number.isFinite(entered) || entered < 0 || entered > 1e9) {
      throw new BadRequest(`The ${CHARGE_LABELS[key].toLowerCase()} amount is not valid`);
    }
    if (entered === 0) continue;
    seen.add(key);
    const gstPercent = billOfSupply ? 0 : charge.gstPercent === "" || charge.gstPercent == null ? 18 : Number(charge.gstPercent);
    if (!GST_RATES.includes(gstPercent)) throw new BadRequest(`GST rate for ${CHARGE_LABELS[key].toLowerCase()} is not valid`);
    const name = key === "other" ? String(charge.name || "").trim().slice(0, 60) || CHARGE_LABELS.other : CHARGE_LABELS[key];
    out.push({ key, name, amount: round2(entered), gstPercent });
  }
  return out;
}

function calculateCharge(charge, preference, taxType) {
  const rate = preference === "none" ? 0 : charge.gstPercent;
  let taxable = charge.amount;
  let gst = 0;
  if (preference === "inclusive" && rate) {
    taxable = round2(charge.amount / (1 + rate / 100));
    gst = round2(charge.amount - taxable);
  } else if (preference === "exclusive" && rate) {
    gst = round2((charge.amount * rate) / 100);
  }
  const split = taxType === "cgst_sgst";
  return {
    ...charge,
    gstPercent: rate,
    taxable,
    gstAmount: gst,
    cgstAmount: split ? round2(gst / 2) : 0,
    sgstAmount: split ? round2(gst / 2) : 0,
    igstAmount: split ? 0 : gst,
    totalAmount: round2(taxable + gst),
  };
}

function computeTotals(rawItems, options) {
  const { taxType, taxMode = "exclusive", billOfSupply = false } = options;
  const chargesPreference = choice(options.chargesPreference, CHARGE_PREFERENCES, "exclusive");
  const discountType = options.discountType === "percent" ? "percent" : "amount";
  const discountValue = Number(options.discountValue) || 0;

  const items = cleanLines(rawItems, { billOfSupply }).map((l) => calculateLine(l, taxType, taxMode));

  const charges = cleanCharges(options.charges, { billOfSupply }).map((c) => calculateCharge(c, billOfSupply ? "none" : chargesPreference, taxType));
  const chargesTaxable = sum(charges, (c) => c.taxable);
  const chargesTax = sum(charges, (c) => c.gstAmount);

  const subTotal = sum(items, (i) => i.taxableAmount);
  const totalCess = sum(items, (i) => i.cessAmount);
  // Tax is summed before the CGST/SGST halves are rounded, so odd paise do not
  // inflate the total.
  const totalTax = round2(sum(items, (i) => i.totalAmount - i.taxableAmount - i.cessAmount) + chargesTax);
  const discountAmount =
    discountType === "percent" ? round2((subTotal * discountValue) / 100) : round2(discountValue);

  if (discountValue < 0 || discountAmount > subTotal + totalTax + totalCess) {
    throw new BadRequest("Discount cannot be negative or more than the bill");
  }

  const totalAmount = round2(subTotal + chargesTaxable - discountAmount + totalTax + totalCess);

  // Tax collected at source is added on top of the bill
  const tcsMode = choice(options.tcsMode, TCS_MODES, "");
  const tcsValue = tcsMode ? Number(options.tcsValue) || 0 : 0;
  if (tcsValue < 0 || (tcsMode && tcsMode !== "amount" && tcsValue > 100)) throw new BadRequest("TCS is not valid");
  const tcsBase = tcsMode === "percent_total" ? totalAmount : subTotal + chargesTaxable - discountAmount;
  const tcsAmount = !tcsMode ? 0 : tcsMode === "amount" ? round2(tcsValue) : round2((tcsBase * tcsValue) / 100);
  const grandTotal = Math.round(totalAmount + tcsAmount);

  return {
    items,
    discountType,
    discountValue,
    discountAmount,
    subTotal,
    charges,
    chargesPreference,
    chargesTaxable,
    chargesTax,
    tcsMode,
    tcsValue,
    tcsAmount,
    totalCgst: round2(sum(items, (i) => i.cgstAmount) + sum(charges, (c) => c.cgstAmount)),
    totalSgst: round2(sum(items, (i) => i.sgstAmount) + sum(charges, (c) => c.sgstAmount)),
    totalIgst: round2(sum(items, (i) => i.igstAmount) + sum(charges, (c) => c.igstAmount)),
    totalTax,
    totalCess,
    totalAmount,
    roundOff: round2(grandTotal - totalAmount - tcsAmount),
    grandTotal,
  };
}

module.exports = { CHARGE_LABELS, GST_RATES, taxTypeFor, cleanLines, calculateLine, computeTotals };
