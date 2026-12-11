const mongoose = require("mongoose");
const { formatOf } = require("../services/fields");
const { stateCodeFor } = require("../services/states");

const buyerSchema = new mongoose.Schema(
  {
    // Every buyer belongs to the logged-in user (multi-user support)
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: [true, "Buyer name is required"],
      trim: true,
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
      // GSTIN format: 22AAAAA0000A1Z5 (15 characters)
      validate: {
        validator: function (v) {
          // Allow empty string (unregistered buyers / B2C)
          if (!v || v === "") return true;
          return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(v);
        },
        message: "Invalid GSTIN format",
      },
    },
    // State code is the first 2 digits of GSTIN (e.g. "07" for Delhi)
    // Used to decide CGST+SGST vs IGST on invoices
    stateCode: {
      type: String,
      trim: true,
      default: "",
    },
    address: {
      type: String,
      trim: true,
      default: "",
    },
    city: {
      type: String,
      trim: true,
      default: "",
    },
    state: {
      type: String,
      trim: true,
      default: "",
    },
    pincode: {
      type: String,
      trim: true,
      default: "",
      validate: formatOf("pincode", "pincode"),
    },
    gstTreatment: {
      type: String,
      enum: {
        values: ["", "registered", "composition", "unregistered", "consumer", "overseas", "sez"],
        message: "That GST treatment is not supported",
      },
      default: "",
    },
    // A label and value of the shop's own choosing
    optionalField1: { type: String, trim: true, default: "", maxlength: 60 },
    optionalValue1: { type: String, trim: true, default: "", maxlength: 200 },
    // What the buyer already owed when they were added here
    openingBalance: { type: Number, default: 0, min: 0 },
    openingPayments: [
      {
        amount: { type: Number, required: true },
        date: { type: Date, default: Date.now },
        mode: { type: String, default: "upi" },
        note: { type: String, default: "" },
      },
    ],
    // 0 means no limit
    creditLimit: { type: Number, default: 0, min: 0 },
    mobile: {
      type: String,
      trim: true,
      default: "",
      validate: formatOf("contactMobile", "mobile"),
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
      validate: formatOf("email", "email"),
    },
  },
  {
    timestamps: true,
  }
);

// ─── Auto-extract state code from GSTIN before saving ────────────────────────
// GSTIN starts with 2-digit state code, e.g. "07AAAAA0000A1Z5" → stateCode = "07"
buyerSchema.pre("save", function () {
  if (this.gstin && this.gstin.length >= 2) {
    this.stateCode = this.gstin.substring(0, 2);
  } else if (this.isModified("state") || this.isModified("gstin")) {
    this.stateCode = stateCodeFor(this.state);
  }
});

buyerSchema.set("optimisticConcurrency", true);
buyerSchema.add({ lockedUntil: { type: Date, default: null, select: false } });

module.exports = mongoose.model("Buyer", buyerSchema);