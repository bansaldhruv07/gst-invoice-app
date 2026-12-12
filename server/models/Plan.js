const mongoose = require("mongoose");

const planSchema = new mongoose.Schema({
  name:        { type: String, required: true }, // "free", "starter", "growth", "pro"
  displayName: { type: String, required: true }, // "Free", "Starter", etc.
  price:       { type: Number, required: true }, // monthly price in INR (0 for free)
  listPrice:   { type: Number, default: 0 },     // regular monthly price, shown struck out
  yearlyPrice: { type: Number, default: 0 },     // price of one year paid at once
  version:     { type: Number, default: 1 },     // see services/seedPlans.js
  
  // Razorpay plan ID — created on Razorpay dashboard
  razorpayPlanId: { type: String, default: "" },
  // The monthly amount that Razorpay plan charges, to know when it is out of date
  razorpayPlanAmount: { type: Number, default: 0 },

  // Feature limits (-1 = unlimited)
  limits: {
    invoicesPerMonth: { type: Number, default: 10 },
    invoicesTotal:    { type: Boolean, default: false }, // the invoice limit counts all invoices, not one month
    buyers:           { type: Number, default: 5  },
    items:            { type: Number, default: 10 },
    workers:          { type: Number, default: 0  }, // attendance and wages
  },

  // Feature flags
  features: {
    paymentTracking: { type: Boolean, default: false },
    gstReports:      { type: Boolean, default: false },
    multiUser:       { type: Boolean, default: false },
    accountantLogin: { type: Boolean, default: false }, // one login for the business's accountant
    customLogo:      { type: Boolean, default: false },
    emailInvoice:    { type: Boolean, default: false },
    prioritySupport: { type: Boolean, default: false },
  },

  isActive: { type: Boolean, default: true },
}, { timestamps: true });

require("../services/caches").forgetOnWrite(planSchema, { everyone: true });

module.exports = mongoose.model("Plan", planSchema);