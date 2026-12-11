const mongoose = require("mongoose");
const { formatOf } = require("../services/fields");
const { stateCodeFor } = require("../services/states");

const sellerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name:    { type: String, required: true, trim: true },
    gstin:   { type: String, trim: true, uppercase: true, default: "", validate: formatOf("gstin", "gstin") },
    stateCode: { type: String, default: "" },
    address: { type: String, default: "" },
    city:    { type: String, default: "" },
    state:   { type: String, default: "" },
    pincode: { type: String, trim: true, default: "", validate: formatOf("pincode", "pincode") },
    mobile:  { type: String, trim: true, default: "", validate: formatOf("contactMobile", "mobile") },
    // What the business already owed this seller when they were added here
    openingBalance: { type: Number, default: 0, min: 0 },
    email:   { type: String, trim: true, default: "", lowercase: true, validate: formatOf("email", "email") },
  },
  { timestamps: true }
);

// Auto-extract state code from GSTIN
sellerSchema.pre("save", function () {
  if (this.gstin && this.gstin.length >= 2) {
    this.stateCode = this.gstin.substring(0, 2);
  } else if (this.isModified("state") || this.isModified("gstin")) {
    this.stateCode = stateCodeFor(this.state);
  }
});

module.exports = mongoose.model("Seller", sellerSchema);