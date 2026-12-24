const mongoose = require("mongoose");

// Razorpay event ids already handled. They are forgotten after 30 days.
const webhookEventSchema = new mongoose.Schema({
  eventId: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now, expires: 30 * 24 * 60 * 60 },
});

module.exports = mongoose.model("WebhookEvent", webhookEventSchema);
