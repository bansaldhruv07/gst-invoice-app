// Accounts given a plan without paying, so every feature can be tried: set
// COMPED_ACCOUNTS on the server to email:plan pairs, such as
//   me+pro@gmail.com:growth,me+starter@gmail.com:starter
// A bare email gets the top plan. The list is read when the server starts.
const parse = (value) =>
  new Map(
    String(value || "")
      .split(",")
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean)
      .map((entry) => {
        const cut = entry.lastIndexOf(":");
        return cut > 0 ? [entry.slice(0, cut), entry.slice(cut + 1)] : [entry, "growth"];
      }),
  );

// The plan name an email is given, or "" for none
const compedPlan = (email, value = process.env.COMPED_ACCOUNTS) =>
  (email && parse(value).get(String(email).trim().toLowerCase())) || "";

module.exports = { compedPlan };
