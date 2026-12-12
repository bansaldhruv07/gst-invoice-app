// Who a plan lets sign in besides the owner. Pro has staff and accountant logins
// (up to 10); Starter has one login, for the accountant.
const MAX_MEMBERS = 10;

function teamSeats(plan) {
  const features = plan?.features || {};
  if (features.multiUser) return { allowed: true, max: MAX_MEMBERS, roles: ["staff", "accountant"] };
  if (features.accountantLogin) return { allowed: true, max: 1, roles: ["accountant"] };
  return { allowed: false, max: 0, roles: [] };
}

module.exports = { teamSeats, MAX_MEMBERS };
