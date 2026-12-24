const { round2, sum } = require("./common");

const AUTO_PAID_NOTE = "Marked as paid";

// Recomputes what is still owed from payments and credit notes. Cancelled
// invoices keep their status.
// paidAmount is money actually received; TDS the buyer deducted also settles the bill.
const tdsOf = (invoice) => sum(invoice.paymentHistory || [], (p) => p.tdsAmount || 0);

function refreshBalance(invoice) {
  const paid = sum(invoice.paymentHistory, (p) => p.amount);
  const tds = tdsOf(invoice);
  const credited = round2(invoice.creditedAmount);
  invoice.paidAmount = paid;
  invoice.balanceAmount = Math.max(0, round2(invoice.grandTotal - paid - tds - credited));
  if (invoice.status !== "cancelled") {
    invoice.status =
      invoice.balanceAmount === 0 ? "paid" : paid > 0 || tds > 0 || credited > 0 ? "partial" : "unpaid";
  }
  return invoice;
}

module.exports = { refreshBalance, tdsOf, AUTO_PAID_NOTE };
