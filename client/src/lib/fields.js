// Details that have a fixed format: what may be typed, and what is accepted.
// The server applies the same rules (server/services/fields.js); a test keeps
// the two in step.

const only = (pattern, max) => (value) => String(value).replace(pattern, "").slice(0, max);
const capitals = (max) => (value) => String(value).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, max);

const INDIAN_MOBILE = /^(?:\+?91|0)?[6-9]\d{9}$/;
const compact = (value) => String(value).replace(/[\s()-]/g, "");

export const RULES = {
  // A person who signs in or works here: an Indian mobile number
  mobile: {
    clean: only(/[^\d+\s-]/g, 16),
    valid: (v) => INDIAN_MOBILE.test(compact(v)),
    message: "Enter a 10-digit mobile number starting with 6, 7, 8 or 9",
    attrs: { type: "tel", inputMode: "tel", placeholder: "98765 43210", autoComplete: "tel" },
  },
  // A buyer or seller, who may be abroad
  contactMobile: {
    clean: only(/[^\d+\s-]/g, 20),
    valid: (v) => INDIAN_MOBILE.test(compact(v)) || /^\+(?!91)\d{8,15}$/.test(compact(v)),
    message: "Enter 10 digits, or + and the country code for a number abroad",
    attrs: { type: "tel", inputMode: "tel" },
  },
  // A business may print a landline, or more than one number
  phone: {
    clean: only(/[^\d+\s(),/-]/g, 40),
    valid: (v) => String(v).split(/[,/]/).every((part) => /^\d{6,13}$/.test(compact(part).replace(/^\+/, ""))),
    message: "Enter a phone number of 6 to 13 digits",
    attrs: { type: "tel", inputMode: "tel" },
  },
  email: {
    clean: only(/\s/g, 100),
    valid: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v),
    message: "Enter an email such as name@example.com",
    attrs: { type: "email", inputMode: "email", autoCapitalize: "none" },
  },
  gstin: {
    clean: capitals(15),
    valid: (v) => /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v),
    message: "A GSTIN has 15 characters, such as 07ABCDE1234F1Z5",
    attrs: { autoCapitalize: "characters", spellCheck: false },
  },
  pan: {
    clean: capitals(10),
    valid: (v) => /^[A-Z]{5}\d{4}[A-Z]$/.test(v),
    message: "A PAN has 10 characters, such as ABCDE1234F",
    attrs: { autoCapitalize: "characters", spellCheck: false },
  },
  pincode: {
    clean: only(/\D/g, 6),
    valid: (v) => /^[1-9]\d{5}$/.test(v),
    message: "A pincode has 6 digits",
    attrs: { inputMode: "numeric" },
  },
  stateCode: {
    clean: only(/\D/g, 2),
    valid: (v) => /^(0[1-9]|[1-3]\d|9[79])$/.test(v),
    message: "A GST state code has 2 digits, such as 07",
    attrs: { inputMode: "numeric" },
  },
  ifsc: {
    clean: capitals(11),
    valid: (v) => /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v),
    message: "An IFSC has 11 characters: 4 letters, a zero, then 6 more",
    attrs: { autoCapitalize: "characters", spellCheck: false },
  },
  bankAccount: {
    clean: only(/\D/g, 18),
    valid: (v) => /^\d{9,18}$/.test(v),
    message: "A bank account number has 9 to 18 digits",
    attrs: { inputMode: "numeric" },
  },
  hsn: {
    clean: only(/\D/g, 8),
    valid: (v) => /^(\d{2}){1,4}$/.test(v),
    message: "An HSN or SAC code has 2, 4, 6 or 8 digits",
    attrs: { inputMode: "numeric" },
  },
  vehicle: {
    clean: (v) => String(v).toUpperCase().replace(/[^A-Z0-9 -]/g, "").slice(0, 14),
    valid: (v) => /^[A-Z0-9]{6,11}$/.test(compact(v)),
    message: "Enter a vehicle number, such as DL1LAB1234",
    attrs: { autoCapitalize: "characters", spellCheck: false },
  },
  transporterId: {
    clean: capitals(15),
    valid: (v) => /^[0-9A-Z]{15}$/.test(v),
    message: "A transporter ID has 15 characters",
    attrs: { autoCapitalize: "characters", spellCheck: false },
  },
  upi: {
    clean: only(/\s/g, 100),
    valid: (v) => /^[A-Za-z0-9._-]{2,}@[A-Za-z][A-Za-z0-9.-]+$/.test(v),
    message: "A UPI ID looks like shopname@bank",
    attrs: { autoCapitalize: "none", spellCheck: false },
  },
  ewayBill: {
    clean: only(/[^\d ]/g, 18),
    valid: (v) => /^(\d{12}|\d{14})$/.test(compact(v)),
    message: "An e-way bill number has 12 or 14 digits",
    attrs: { inputMode: "numeric" },
  },
};

// What is wrong with a value, or "" when it is empty or fine
export function fieldError(kind, value) {
  const text = String(value ?? "").trim();
  return text && !RULES[kind].valid(text) ? RULES[kind].message : "";
}

// The first problem among several [kind, value, label] entries, for forms that
// build their fields from a list. Empty when everything is fine.
export function firstFieldError(entries) {
  for (const [kind, value, label] of entries) {
    const message = fieldError(kind, value);
    if (message) return label ? `${label}: ${message}` : message;
  }
  return "";
}
