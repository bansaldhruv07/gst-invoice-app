// Bills deleted this month still count towards the plan's monthly limit, so
// deleting cannot be used to make unlimited bills. A plan that limits all
// invoices (the free plan) counts every deletion.
const { istDate } = require("./common");

const thisMonth = () => istDate(Date.now()).slice(0, 7);

const deletedThisMonth = (user) =>
  user?.invoiceDeletions?.month === thisMonth() ? user.invoiceDeletions.count : 0;

const deletedTotal = (user) => user?.invoiceDeletions?.total || 0;

module.exports = { thisMonth, deletedThisMonth, deletedTotal };
