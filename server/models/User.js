const mongoose = require("mongoose");
const { formatOf } = require("../services/fields");
const bcrypt = require("bcryptjs");
const { BILL_TEMPLATES, BILL_COLORS } = require("../services/billDesigns");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
    },
    // Optional second way to sign in: ten digits, left out when not given
    mobile: { type: String, trim: true, default: undefined },
    // Staff logins point at the business owner's account; owners have none
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    role: { type: String, enum: ["owner", "staff", "accountant"], default: "owner" },
    disabled: { type: Boolean, default: false },

    // Sign-ins issued before this moment stop working
    passwordChangedAt: { type: Date, default: null },
    resetTokenHash: { type: String, default: undefined, index: { sparse: true } },
    resetTokenExpires: { type: Date, default: undefined },

    subscription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subscription",
      default: null,
    },
    pan:{
      type: String,
      unique: true,
      sparse: true, // users without a PAN are left out of the unique index
    },

    // Custom logo URL (Pro/Starter feature)
    logoUrl: { type: String, default: "" },

    // Supplier details for business profile
    supplierName: { type: String, default: "" },
    supplierGstin: { type: String, trim: true, uppercase: true, default: "", validate: formatOf("gstin", "supplierGstin") },
    supplierAddress: { type: String, default: "" },
    supplierCity: { type: String, default: "" },
    supplierState: { type: String, default: "" },
    supplierPincode: { type: String, trim: true, default: "", validate: formatOf("pincode", "supplierPincode") },
    supplierPhone: { type: String, trim: true, default: "", validate: formatOf("mobile", "supplierPhone") },
    supplierPan: { type: String, trim: true, uppercase: true, default: "", validate: formatOf("pan", "supplierPan") },
    supplierEmail: { type: String, trim: true, default: "", validate: formatOf("email", "supplierEmail") },
    supplierBankName: { type: String, default: "" },
    supplierBankAccount: { type: String, trim: true, default: "", validate: formatOf("bankAccount", "supplierBankAccount") },
    supplierBankIfsc: { type: String, trim: true, uppercase: true, default: "", validate: formatOf("ifsc", "supplierBankIfsc") },
    supplierBankBranch: { type: String, default: "" },
    supplierBankHolder: { type: String, default: "" },
    // Saved bank accounts. The primary one is copied into the supplierBank* fields
    // above, which is what bills print when no other account is chosen.
    bankAccounts: {
      type: [
        {
          holderName: { type: String, trim: true, default: "" },
          bankName: { type: String, trim: true, default: "" },
          accountNumber: { type: String, trim: true, default: "" },
          ifsc: { type: String, trim: true, uppercase: true, default: "" },
          branch: { type: String, trim: true, default: "" },
          primary: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
    supplierStateCode: { type: String, trim: true, default: "07", validate: formatOf("stateCode", "supplierStateCode") },
    supplierSignatureUrl: { type: String, default: "" },

    // Invoice preferences
    // Deleted bills still count towards the month's plan limit
    invoiceDeletions: {
      month: { type: String, default: "" }, count: { type: Number, default: 0 },
      total: { type: Number, default: 0 }, // for plans that limit all invoices, not one month
    },
    invoicePrefix: { type: String, default: "", uppercase: true, trim: true, maxlength: 5 },
    invoiceStartNumber: { type: Number, default: 1, min: 1, max: 99999 },
    defaultTerms: { type: String, default: "" },
    upiId: { type: String, default: "", trim: true, maxlength: 100 },
    // How printed bills look
    billTemplate: { type: String, enum: BILL_TEMPLATES, default: "classic" },
    billColor: { type: String, enum: BILL_COLORS, default: "blue" },
  },

  {
    timestamps: true, // adds createdAt and updatedAt automatically
  },
);

// One account per mobile number; accounts without one are left out
userSchema.index(
  { mobile: 1 },
  { unique: true, partialFilterExpression: { mobile: { $type: "string" } } },
);

// ─── Pre-save hook: hash password before saving to DB ─────────────────────────
// This runs automatically every time a user document is saved
userSchema.pre("save", async function () {
  // Only hash if password was actually changed (not on other updates)
  if (!this.isModified("password")) return;

  // Salt rounds = 10 means bcrypt runs 2^10 = 1024 hashing iterations
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// ─── Instance method: compare plain password with hashed one ──────────────────
// Used during login: user.comparePassword("mypassword123")
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Whoever is signed in is remembered for a few seconds; a change is seen at once
require("../services/caches").forgetOnWrite(userSchema);

module.exports = mongoose.model("User", userSchema);
