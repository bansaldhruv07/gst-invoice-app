// The same GST rules the server applies (server/services/gst.js), so the form
// shows exactly what will be saved. The tests compare the two.
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const sum = (list, pick) => round2(list.reduce((total, x) => total + (Number(pick(x)) || 0), 0));

const ALWAYS_IGST = ["sez", "overseas"];

export const taxTypeFor = (supplierStateCode, buyerStateCode, gstTreatment) =>
  ALWAYS_IGST.includes(gstTreatment) || (buyerStateCode && buyerStateCode !== supplierStateCode)
    ? "igst"
    : "cgst_sgst";

export function calculateLine(raw, taxType, documentTaxMode = "exclusive", billOfSupply = false) {
  const number = (v) => Math.max(0, Number(v) || 0);
  const quantity = number(raw.quantity);
  const rate = number(raw.rate);
  const gstPercent = billOfSupply ? 0 : number(raw.gstPercent);
  const discountValue = number(raw.discountValue);
  const cessValue = billOfSupply ? 0 : number(raw.cessValue);
  const mode = raw.taxMode || documentTaxMode;

  const gross = rate * quantity;
  const discount = Math.min(gross, raw.discountType === "amount" ? discountValue : (gross * discountValue) / 100);
  const net = gross - discount;
  const cessRate = raw.cessType === "amount" ? 0 : cessValue;
  const cessFixed = raw.cessType === "amount" ? cessValue : 0;

  let taxable = net;
  let gst = (net * gstPercent) / 100;
  let cess = (net * cessRate) / 100 + cessFixed;
  if (mode === "inclusive") {
    taxable = Math.max(0, net - cessFixed) / (1 + (gstPercent + cessRate) / 100);
    cess = (taxable * cessRate) / 100 + cessFixed;
    gst = gstPercent ? net - taxable - cess : 0;
  }
  const taxableAmount = round2(taxable);
  const gstAmount = round2(gst);
  const cessAmount = round2(cess);
  const split = taxType !== "igst";

  return {
    ...raw,
    taxMode: mode,
    gross: round2(gross),
    discountAmount: round2(discount),
    taxableAmount,
    gstAmount,
    cgstAmount: split ? round2(gstAmount / 2) : 0,
    sgstAmount: split ? round2(gstAmount / 2) : 0,
    igstAmount: split ? 0 : gstAmount,
    cessAmount,
    totalAmount: round2(taxableAmount + gstAmount + cessAmount),
  };
}

// Freight, insurance, loading, packaging and one other charge. The server applies
// the same rules (cleanCharges and calculateCharge in server/services/gst.js).
export const CHARGES = [
  ["freight", "Freight Charge"],
  ["insurance", "Insurance Charge"],
  ["loading", "Loading Charge"],
  ["packaging", "Packaging Charge"],
  ["other", "Other Charge"],
];
export const TCS_MODES = [
  ["percent_taxable", "Percent wise on Taxable Amount"],
  ["percent_total", "Percent wise on Total Amount"],
  ["amount", "Amount wise"],
];

// What a single charge adds: its taxable value, GST and final amount
export function calculateCharge(raw, preference, taxType, billOfSupply = false) {
  const amount = Math.max(0, Number(raw.amount) || 0);
  const entered = raw.gstPercent === "" || raw.gstPercent == null ? 18 : Number(raw.gstPercent) || 0;
  const rate = billOfSupply || preference === "none" ? 0 : entered;
  let taxable = round2(amount);
  let gst = 0;
  if (preference === "inclusive" && rate) {
    taxable = round2(amount / (1 + rate / 100));
    gst = round2(amount - taxable);
  } else if (preference !== "inclusive" && preference !== "none" && rate) {
    gst = round2((amount * rate) / 100);
  }
  const split = taxType !== "igst";
  return {
    ...raw,
    amount: round2(amount),
    gstPercent: rate,
    taxable,
    gstAmount: gst,
    cgstAmount: split ? round2(gst / 2) : 0,
    sgstAmount: split ? round2(gst / 2) : 0,
    igstAmount: split ? 0 : gst,
    totalAmount: round2(taxable + gst),
  };
}

export function computeTotals(rawLines, options) {
  const { taxType, taxMode = "exclusive", billOfSupply = false, discountType, discountValue } = options;
  const preference = ["exclusive", "inclusive", "none"].includes(options.chargesPreference) ? options.chargesPreference : "exclusive";
  const items = rawLines.map((l) => calculateLine(l, taxType, taxMode, billOfSupply));
  const subTotal = sum(items, (i) => i.taxableAmount);
  const totalCess = sum(items, (i) => i.cessAmount);
  const charges = (options.charges || [])
    .filter((c) => Number(c.amount) > 0)
    .map((c) => calculateCharge(c, preference, taxType, billOfSupply));
  const chargesTaxable = sum(charges, (c) => c.taxable);
  const chargesTax = sum(charges, (c) => c.gstAmount);
  const totalTax = round2(sum(items, (i) => i.totalAmount - i.taxableAmount - i.cessAmount) + chargesTax);
  const value = Math.max(0, Number(discountValue) || 0);
  const discountAmount = discountType === "percent" ? round2((subTotal * value) / 100) : round2(value);
  const totalAmount = round2(subTotal + chargesTaxable - discountAmount + totalTax + totalCess);

  const tcsMode = TCS_MODES.some(([value]) => value === options.tcsMode) ? options.tcsMode : "";
  const tcsValue = tcsMode ? Math.max(0, Number(options.tcsValue) || 0) : 0;
  const tcsBase = tcsMode === "percent_total" ? totalAmount : subTotal + chargesTaxable - discountAmount;
  const tcsAmount = !tcsMode ? 0 : tcsMode === "amount" ? round2(tcsValue) : round2((tcsBase * tcsValue) / 100);
  const grandTotal = Math.round(totalAmount + tcsAmount);
  return {
    items,
    subTotal,
    charges,
    chargesTaxable,
    chargesTax,
    tcsAmount,
    totalCgst: round2(sum(items, (i) => i.cgstAmount) + sum(charges, (c) => c.cgstAmount)),
    totalSgst: round2(sum(items, (i) => i.sgstAmount) + sum(charges, (c) => c.sgstAmount)),
    totalIgst: round2(sum(items, (i) => i.igstAmount) + sum(charges, (c) => c.igstAmount)),
    totalTax,
    totalCess,
    discountAmount,
    totalAmount,
    roundOff: round2(grandTotal - totalAmount - tcsAmount),
    grandTotal,
  };
}
