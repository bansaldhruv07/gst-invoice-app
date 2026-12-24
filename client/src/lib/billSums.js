// The figures a printed bill shows below its items. Extra charges (freight and
// the like) and TCS are part of the bill but are not lines in the item table.
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const sum = (list, pick) => round2(list.reduce((total, x) => total + (pick(x) || 0), 0));

export function billSums(invoice) {
  const items = invoice.items || [];
  const charges = invoice.charges || [];
  const itemsTotal = sum(items, (i) => i.totalAmount);
  const chargesTotal = sum(charges, (c) => c.totalAmount);
  const chargesTaxable = sum(charges, (c) => c.taxable);
  const discount = round2(invoice.discountAmount);
  const tcs = round2(invoice.tcsAmount);
  return {
    charges,
    chargesTaxable,
    discount,
    tcs,
    cess: sum(items, (i) => i.cessAmount),
    gst: round2(sum(items, (i) => i.totalAmount - i.taxableAmount - (i.cessAmount || 0)) + sum(charges, (c) => c.gstAmount)),
    // CGST, SGST or IGST: the lines plus the charges
    tax: (key) => round2(sum(items, (i) => i[key]) + sum(charges, (c) => c[key])),
    roundOff: round2(invoice.grandTotal - (itemsTotal + chargesTotal - discount + tcs)),
  };
}
