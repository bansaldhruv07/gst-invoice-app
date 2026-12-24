// Details that have a fixed format, and what is accepted for each. The website
// applies the same rules while people type (client/src/lib/fields.js), and a test
// keeps the two in step. A saved record is checked only when the detail was
// changed, so an older record with an unusual value can still be edited.
const compact = (value) => String(value).replace(/[\s()-]/g, "");
const INDIAN_MOBILE = /^(?:\+?91|0)?[6-9]\d{9}$/;

const RULES = {
  mobile: {
    valid: (v) => INDIAN_MOBILE.test(compact(v)),
    message: "Enter a 10-digit mobile number starting with 6, 7, 8 or 9",
  },
  contactMobile: {
    valid: (v) => INDIAN_MOBILE.test(compact(v)) || /^\+(?!91)\d{8,15}$/.test(compact(v)),
    message: "Enter 10 digits, or + and the country code for a number abroad",
  },
  phone: {
    valid: (v) => String(v).split(/[,/]/).every((part) => /^\d{6,13}$/.test(compact(part).replace(/^\+/, ""))),
    message: "Enter a phone number of 6 to 13 digits",
  },
  email: {
    valid: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v),
    message: "Enter an email such as name@example.com",
  },
  gstin: {
    valid: (v) => /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v),
    message: "A GSTIN has 15 characters, such as 07ABCDE1234F1Z5",
  },
  pan: {
    valid: (v) => /^[A-Z]{5}\d{4}[A-Z]$/.test(v),
    message: "A PAN has 10 characters, such as ABCDE1234F",
  },
  pincode: {
    valid: (v) => /^[1-9]\d{5}$/.test(v),
    message: "A pincode has 6 digits",
  },
  stateCode: {
    valid: (v) => /^(0[1-9]|[1-3]\d|9[79])$/.test(v),
    message: "A GST state code has 2 digits, such as 07",
  },
  ifsc: {
    valid: (v) => /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v),
    message: "An IFSC has 11 characters: 4 letters, a zero, then 6 more",
  },
  bankAccount: {
    valid: (v) => /^\d{9,18}$/.test(v),
    message: "A bank account number has 9 to 18 digits",
  },
  hsn: {
    valid: (v) => /^(\d{2}){1,4}$/.test(v),
    message: "An HSN or SAC code has 2, 4, 6 or 8 digits",
  },
  vehicle: {
    valid: (v) => /^[A-Z0-9]{6,11}$/.test(compact(v)),
    message: "Enter a vehicle number, such as DL1LAB1234",
  },
  transporterId: {
    valid: (v) => /^[0-9A-Z]{15}$/.test(v),
    message: "A transporter ID has 15 characters",
  },
  upi: {
    valid: (v) => /^[A-Za-z0-9._-]{2,}@[A-Za-z][A-Za-z0-9.-]+$/.test(v),
    message: "A UPI ID looks like shopname@bank",
  },
  ewayBill: {
    valid: (v) => /^(\d{12}|\d{14})$/.test(compact(v)),
    message: "An e-way bill number has 12 or 14 digits",
  },
};

// What is wrong with a value, or "" when it is empty or fine
function problem(kind, value) {
  const text = String(value ?? "").trim();
  return text && !RULES[kind].valid(text) ? RULES[kind].message : "";
}

// For a field in a model: refuses a wrong value, but only when it was changed
function formatOf(kind, path) {
  return {
    validator(value) {
      if (typeof this?.isModified === "function" && !this.isModified(path)) return true;
      return !problem(kind, value);
    },
    message: RULES[kind].message,
  };
}

module.exports = { RULES, problem, formatOf };
