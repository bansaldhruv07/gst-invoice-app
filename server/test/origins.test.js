// The website may be opened from more than one address, such as a second domain.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { websiteList, mainWebsite } = require("../services/origins");

test("CLIENT_URL can list several addresses, and the first is the main one", () => {
  const setting = " https://munimbook.in/ ,https://www.munimbook.in,https://old.vercel.app/ ";
  assert.deepEqual(websiteList(setting), ["https://munimbook.in", "https://www.munimbook.in", "https://old.vercel.app"]);
  assert.equal(mainWebsite(setting), "https://munimbook.in");
  assert.deepEqual(websiteList("http://localhost:5173"), ["http://localhost:5173"]);
  assert.deepEqual(websiteList(""), []);
  assert.deepEqual(websiteList(undefined), []);
  assert.equal(mainWebsite(""), "");
});
