// Remembers the answer to a heavy read (the overview, reports, ledgers) for a
// few seconds, so opening the same screen again, or changing a filter and back,
// costs nothing. Any change to the business's records makes it out of date.
const { Memo, versionFor } = require("../services/caches");

const ttl = () => (process.env.REPLY_CACHE_MS === undefined ? 20000 : Number(process.env.REPLY_CACHE_MS) || 0);
const replies = new Memo(ttl(), 600);
const TOO_BIG = 400 * 1024;

// Use after `protect`, on reads only
function remember(req, res, next) {
  if (req.method !== "GET" || ttl() <= 0) return next();
  const business = req.user._id;
  const key = `${business}|${versionFor(business)}|${req.role}|${req.originalUrl}`;
  const hit = replies.get(key);
  if (hit) return res.type("json").send(hit);

  const json = res.json.bind(res);
  res.json = (payload) => {
    const text = JSON.stringify(payload);
    if (res.statusCode === 200 && text.length < TOO_BIG) replies.set(key, text);
    return res.type("json").send(text);
  };
  next();
}

module.exports = { remember, replies };
