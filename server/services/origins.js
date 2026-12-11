// CLIENT_URL may list several website addresses, separated by commas. The first
// is the main one (used in emails); the others may also use the server.
const websiteList = (value) =>
  String(value || "").split(",").map((url) => url.trim().replace(/\/+$/, "")).filter(Boolean);

module.exports = { websiteList, mainWebsite: (value) => websiteList(value)[0] || "" };
