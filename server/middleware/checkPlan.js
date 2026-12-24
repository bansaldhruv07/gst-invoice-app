const User         = require("../models/User");
const Subscription = require("../models/Subscription");
const Plan         = require("../models/Plan");
const Invoice      = require("../models/Invoice");
const Buyer        = require("../models/Buyer");
const Item         = require("../models/Item");
const { deletedThisMonth, deletedTotal, thisMonth, takeInvoiceSlot, giveBackInvoiceSlot } = require("../services/usage");
const { sendError } = require("../services/common");
const { plans } = require("../services/caches");
const { compedPlan } = require("../services/comped");

// Auto-debit renewals reach us by webhook, which can lag the billing date
const RENEWAL_GRACE_MS = 3 * 24 * 60 * 60 * 1000;

// A paid plan lasts until the end of the period that was paid for, including
// after cancellation.
function isEntitled(sub) {
  if (!sub || !["active", "trialing", "cancelled"].includes(sub.status)) return false;
  if (!sub.currentPeriodEnd) return sub.status !== "cancelled";
  const grace =
    sub.razorpaySubscriptionId && sub.status === "active" ? RENEWAL_GRACE_MS : 0;
  return sub.currentPeriodEnd.getTime() + grace > Date.now();
}

// ─── Helper: get user's active plan + limits ──────────────────────────────────
// The records are remembered for a few seconds and forgotten when a plan or
// subscription changes; whether the plan has ended is worked out on every call.
async function getUserPlan(userId) {
  const key = String(userId);
  let stored = plans.get(key);
  if (!stored) {
    const user = await User.findById(userId).select("subscription email").populate({
      path:     "subscription",
      populate: { path: "plan" },
    }).lean();
    const sub = user?.subscription || null;
    // A test account is given its plan without paying
    const given = compedPlan(user?.email);
    const comped = given ? await Plan.findOne({ name: given, isActive: true }).lean() : null;
    // Without a paid plan (or when it has ended) the free plan applies
    const freePlan = comped || isEntitled(sub) ? null : await Plan.findOne({ name: "free" }).lean();
    stored = plans.set(key, { sub, freePlan, comped });
  }

  const { sub, freePlan, comped } = stored;
  if (comped) return { plan: comped, sub: null, isActive: true };
  if (!isEntitled(sub)) {
    return { plan: freePlan || (await Plan.findOne({ name: "free" }).lean()), sub: null, isActive: false };
  }
  return { plan: sub.plan, sub, isActive: true };
}

// ─── Middleware: check if user can create an invoice ──────────────────────────
const canCreateInvoice = async (req, res, next) => {
  try {
    const { plan, sub } = await getUserPlan(req.user._id);

    const limit = plan.limits.invoicesPerMonth;

    // -1 means unlimited
    if (limit === -1) return next();

    // Count invoices created this month, or all of them on a plan that limits the total
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const total = Boolean(plan.limits.invoicesTotal);

    const count = await Invoice.countDocuments({
      user:        req.user._id,
      ...(!total && { createdAt: { $gte: startOfMonth } }),
    });

    const made = count + (total ? deletedTotal(req.user) : deletedThisMonth(req.user));
    const scope = total ? "total" : thisMonth();
    // The last slot is taken in one step, so quick repeated requests cannot all pass
    const slot = made < limit && (await takeInvoiceSlot(req.user._id, scope, limit, made));
    if (!slot) {
      return res.status(403).json({
        success:     false,
        limitReached: true,
        message:     total
          ? `The ${plan.displayName} plan includes ${limit} invoices in all, and you have made them. Upgrade to keep billing.`
          : `Invoice limit reached (${limit}/month on ${plan.displayName} plan). Please upgrade.`,
        current:     count,
        limit,
        upgrade:     true,
      });
    }

    // A request that fails gives its slot back
    res.on("finish", () => {
      if (res.statusCode >= 400) giveBackInvoiceSlot(req.user._id, scope).catch((err) => console.error("Usage:", err.message));
    });

    // Attach plan info to request for use in route
    req.plan = plan;
    // The usage count is saved on this record, so it is read afresh
    req.sub  = sub ? await Subscription.findById(sub._id) : null;
    next();
  } catch (err) {
    sendError(req, res, err);
  }
};

// ─── Middleware: check if user can add a buyer ────────────────────────────────
const canAddBuyer = async (req, res, next) => {
  try {
    const { plan } = await getUserPlan(req.user._id);
    const limit    = plan.limits.buyers;

    if (limit === -1) return next();

    const count = await Buyer.countDocuments({ user: req.user._id });

    if (count >= limit) {
      return res.status(403).json({
        success:      false,
        limitReached: true,
        message:      `Buyer limit reached (${limit} on ${plan.displayName} plan). Please upgrade.`,
        current:      count,
        limit,
        upgrade:      true,
      });
    }
    next();
  } catch (err) {
    sendError(req, res, err);
  }
};

// ─── Middleware: check if user can add an item ────────────────────────────────
const canAddItem = async (req, res, next) => {
  try {
    const { plan } = await getUserPlan(req.user._id);
    const limit    = plan.limits.items;

    if (limit === -1) return next();

    const count = await Item.countDocuments({ user: req.user._id });

    if (count >= limit) {
      return res.status(403).json({
        success:      false,
        limitReached: true,
        message:      `Item limit reached (${limit} on ${plan.displayName} plan). Please upgrade.`,
        current:      count,
        limit,
        upgrade:      true,
      });
    }
    next();
  } catch (err) {
    sendError(req, res, err);
  }
};

// ─── Middleware: check feature flag ──────────────────────────────────────────
// Usage: checkFeature("paymentTracking")
const checkFeature = (feature) => async (req, res, next) => {
  try {
    const { plan } = await getUserPlan(req.user._id);

    if (!plan.features[feature]) {
      return res.status(403).json({
        success:  false,
        message:  `${feature} is not available on ${plan.displayName} plan. Please upgrade.`,
        upgrade:  true,
        feature,
      });
    }
    next();
  } catch (err) {
    sendError(req, res, err);
  }
};

module.exports = { canCreateInvoice, canAddBuyer, canAddItem, checkFeature, getUserPlan };