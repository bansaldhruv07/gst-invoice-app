// Bills deleted this month still count towards the plan's monthly limit, so
// deleting cannot be used to make unlimited bills. A plan that limits all
// invoices (the free plan) counts every deletion.
const Usage = require("../models/Usage");
const { istDate } = require("./common");

const thisMonth = () => istDate(Date.now()).slice(0, 7);

const deletedThisMonth = (user) =>
  user?.invoiceDeletions?.month === thisMonth() ? user.invoiceDeletions.count : 0;

const deletedTotal = (user) => user?.invoiceDeletions?.total || 0;

// Takes one slot under a limit, or returns false when none is left. "made" is how
// many bills the account already has; the counter is raised to it first, so a
// counter that fell behind (for example while on an unlimited plan) catches up.
async function takeInvoiceSlot(userId, scope, limit, made) {
  const key = { user: userId, scope };
  const raise = () => Usage.updateOne(key, { $max: { count: made } }, { upsert: true });
  try {
    await raise();
  } catch (err) {
    if (err.code !== 11000) throw err; // two first requests at once: the other one created it
    await raise();
  }
  return Boolean(await Usage.findOneAndUpdate({ ...key, count: { $lt: limit } }, { $inc: { count: 1 } }));
}

// The bill was not made after all
const giveBackInvoiceSlot = (userId, scope) =>
  Usage.updateOne({ user: userId, scope, count: { $gt: 0 } }, { $inc: { count: -1 } });

module.exports = { thisMonth, deletedThisMonth, deletedTotal, takeInvoiceSlot, giveBackInvoiceSlot };
