// The bank accounts a business can print on its bills. One may be the primary
// account (used when nothing else is chosen); a business may also have none.
const express = require("express");
const User = require("../models/User");
const { protect } = require("../middleware/auth");
const { route, BadRequest } = require("../services/common");
const { problem } = require("../services/fields");

const router = express.Router();
router.use(protect);

const MAX_ACCOUNTS = 10;

// The primary account is also kept in the older single-account fields
function syncPrimary(user) {
  const main = user.bankAccounts.find((a) => a.primary);
  user.supplierBankHolder = main?.holderName || "";
  user.supplierBankName = main?.bankName || "";
  user.supplierBankAccount = main?.accountNumber || "";
  user.supplierBankIfsc = main?.ifsc || "";
  user.supplierBankBranch = main?.branch || "";
}

// A business that saved one account before this list existed keeps it
function bringForwardOldAccount(user) {
  if (user.bankAccounts.length || !user.supplierBankAccount) return false;
  user.bankAccounts.push({
    holderName: user.supplierBankHolder || user.supplierName || user.name,
    bankName: user.supplierBankName || "Bank",
    accountNumber: user.supplierBankAccount,
    ifsc: user.supplierBankIfsc,
    branch: user.supplierBankBranch,
    primary: true,
  });
  return true;
}

const show = (a) => ({
  id: a._id, holderName: a.holderName, bankName: a.bankName, accountNumber: a.accountNumber,
  ifsc: a.ifsc, branch: a.branch, primary: Boolean(a.primary),
});

function readAccount(body) {
  const text = (v) => String(v ?? "").trim();
  const account = {
    holderName: text(body.holderName),
    bankName: text(body.bankName),
    accountNumber: text(body.accountNumber).replace(/\s+/g, ""),
    ifsc: text(body.ifsc).toUpperCase(),
    branch: text(body.branch),
  };
  if (!account.bankName) throw new BadRequest("Enter the bank name");
  if (!account.accountNumber) throw new BadRequest("Enter the account number");
  if (!account.holderName) throw new BadRequest("Enter the account holder name");
  const wrong = problem("bankAccount", account.accountNumber) || problem("ifsc", account.ifsc);
  if (wrong) throw new BadRequest(wrong);
  if (account.holderName.length > 100 || account.bankName.length > 100 || account.branch.length > 100) {
    throw new BadRequest("That is too long");
  }
  return account;
}

async function load(req) {
  // The sign-in check keeps some fields out, so read the account again
  const user = await User.findById(req.user._id);
  if (!user) throw new BadRequest("User not found", 404);
  return user;
}

router.get("/", route(async (req, res) => {
  const user = await load(req);
  if (bringForwardOldAccount(user) && req.role === "owner") {
    await user.save();
  }
  res.json({ success: true, accounts: user.bankAccounts.map(show) });
}));

router.post("/", route(async (req, res) => {
  const user = await load(req);
  bringForwardOldAccount(user);
  if (user.bankAccounts.length >= MAX_ACCOUNTS) {
    throw new BadRequest(`You can keep up to ${MAX_ACCOUNTS} bank accounts`);
  }
  const account = readAccount(req.body);
  if (user.bankAccounts.some((a) => a.accountNumber === account.accountNumber)) {
    throw new BadRequest("This account number is already saved");
  }
  // The first account becomes the primary one unless the person says otherwise
  const primary = req.body.primary === undefined ? user.bankAccounts.length === 0 : Boolean(req.body.primary);
  if (primary) user.bankAccounts.forEach((a) => { a.primary = false; });
  user.bankAccounts.push({ ...account, primary });
  syncPrimary(user);
  await user.save();
  res.status(201).json({ success: true, accounts: user.bankAccounts.map(show) });
}));

router.put("/:id", route(async (req, res) => {
  const user = await load(req);
  bringForwardOldAccount(user);
  const found = user.bankAccounts.id(req.params.id);
  if (!found) throw new BadRequest("Bank account not found", 404);
  const account = readAccount({ ...found.toObject(), ...req.body });
  if (user.bankAccounts.some((a) => a.id !== found.id && a.accountNumber === account.accountNumber)) {
    throw new BadRequest("This account number is already saved");
  }
  if (req.body.primary === true) user.bankAccounts.forEach((a) => { a.primary = false; });
  Object.assign(found, account);
  if (req.body.primary !== undefined) found.primary = Boolean(req.body.primary);
  syncPrimary(user);
  await user.save();
  res.json({ success: true, accounts: user.bankAccounts.map(show) });
}));

router.delete("/:id", route(async (req, res) => {
  const user = await load(req);
  bringForwardOldAccount(user);
  const found = user.bankAccounts.id(req.params.id);
  if (!found) throw new BadRequest("Bank account not found", 404);
  found.deleteOne();
  syncPrimary(user);
  await user.save();
  res.json({ success: true, accounts: user.bankAccounts.map(show) });
}));

module.exports = router;
