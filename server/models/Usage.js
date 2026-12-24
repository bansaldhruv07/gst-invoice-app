const mongoose = require("mongoose");

// How many invoices an account has made under a plan limit: "total" for a plan
// that limits all invoices, otherwise the month (2026-11). Deleting a bill does
// not give a slot back.
const usageSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  scope: { type: String, required: true },
  count: { type: Number, default: 0, min: 0 },
});

usageSchema.index({ user: 1, scope: 1 }, { unique: true });

module.exports = mongoose.model("Usage", usageSchema);
