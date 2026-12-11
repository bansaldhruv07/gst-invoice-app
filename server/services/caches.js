// Remembers answers for a few seconds, so a busy server does not ask the
// database the same question again and again. Anything that changes a record
// forgets it at once (see the hooks in the models); the time limit is only a
// safety net. Set AUTH_CACHE_MS=0 to switch this off.
class Memo {
  constructor(ms, max = 3000) {
    this.ms = ms;
    this.max = max;
    this.map = new Map();
  }

  get(key) {
    const hit = this.map.get(key);
    if (!hit) return undefined;
    if (hit.until < Date.now()) {
      this.map.delete(key);
      return undefined;
    }
    return hit.value;
  }

  set(key, value) {
    if (this.ms <= 0) return value;
    // Oldest entries go first when it is full
    if (this.map.size >= this.max) this.map.delete(this.map.keys().next().value);
    this.map.set(key, { value, until: Date.now() + this.ms });
    return value;
  }

  delete(key) {
    this.map.delete(String(key));
  }

  clear() {
    this.map.clear();
  }
}

const ms = () => (process.env.AUTH_CACHE_MS === undefined ? 15000 : Number(process.env.AUTH_CACHE_MS) || 0);

// Signed-in people, and the plan each business is on
const accounts = new Memo(ms());
const plans = new Memo(ms());

// How many times each business's records have changed. Saved answers carry the
// number they were made at, so a change makes them all out of date at once.
const versions = new Map();
const versionOf = (id) => versions.get(String(id)) || 0;
const bump = (id) => {
  versions.set(String(id), versionOf(id) + 1);
  // Only the busiest are kept in mind; the rest start again from zero
  if (versions.size > 20000) versions.delete(versions.keys().next().value);
};
let everyoneVersion = 0;

// A person's record changed
function forgetUser(id) {
  accounts.delete(id);
  plans.delete(id);
  bump(id);
}

// Something changed and it is not known whose record: forget everything
function forgetAll() {
  accounts.clear();
  plans.clear();
  everyoneVersion += 1;
}

// Adds the hooks that keep the memory honest to a model's schema.
//   userField: the field holding whose record this is ("_id" for a user itself)
//   everyone: any change forgets everything (for the few records shared by all)
function forgetOnWrite(schema, { userField = "_id", everyone = false } = {}) {
  const ofDoc = (doc) => (everyone || !doc?.[userField] ? forgetAll() : forgetUser(doc[userField]));
  schema.pre("save", function () {
    ofDoc(this);
  });
  schema.post("save", function () {
    ofDoc(this);
  });
  const queries = [
    "updateOne", "updateMany", "findOneAndUpdate", "findOneAndReplace", "replaceOne",
    "deleteOne", "deleteMany", "findOneAndDelete",
  ];
  const forget = function () {
    const filter = this.getFilter?.() || {};
    const id = filter[userField];
    const single = typeof id === "string" || id?._bsontype === "ObjectId";
    if (!everyone && single) forgetUser(id);
    else forgetAll();
  };
  schema.pre(queries, forget);
  schema.post(queries, forget);
}

const versionFor = (id) => `${everyoneVersion}.${versionOf(id)}`;

module.exports = { Memo, accounts, plans, forgetUser, forgetAll, forgetOnWrite, bump, versionFor };
