// Read-only stand-in for the Mongoose models, fed from data/demo.json (DATA_SOURCE=json).
// Used for the public demo on Vercel, which has no database and a read-only disk:
// reads behave like MongoDB (via mingo), writes are accepted and dropped.
import { Query, aggregate as mingoAggregate } from "mingo";
import raw from "../data/demo.json" with { type: "json" };

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;
const revive = (v) =>
  Array.isArray(v) ? v.map(revive) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, revive(x)])) : typeof v === "string" && ISO.test(v) ? new Date(v) : v;

const data = Object.fromEntries(Object.entries(raw).map(([k, rows]) => [k, revive(rows)]));
const clone = (v) => structuredClone(v);

// Which field points at which collection, for populate().
const REFS = {
  users: { zone: "zones", zones: "zones", partner: "users", deliveryPartner: "users" },
  parcels: { pickupZone: "zones", recipientZone: "zones", courier: "users", deliveredBy: "users", sender: "users", partner: "users" },
  transactions: { user: "users" },
  zones: {},
  settings: {},
};

// Mongo filters may hold ObjectIds; here every id is a string.
const norm = (v) =>
  v == null || v instanceof Date || v instanceof RegExp
    ? v
    : Array.isArray(v)
      ? v.map(norm)
      : typeof v === "object"
        ? v._bsontype || typeof v.toHexString === "function"
          ? String(v)
          : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, norm(x)]))
        : v;

function populateOne(coll, doc, spec) {
  const { path, select } = typeof spec === "string" ? { path: spec } : spec;
  const target = REFS[coll][path];
  if (!target || doc[path] == null) return;
  const pick = (id) => {
    const found = data[target].find((d) => d._id === String(id));
    if (!found || !select) return found ? clone(found) : null;
    const keys = (typeof select === "string" ? select.split(/\s+/) : Object.keys(select)).filter(Boolean);
    return Object.fromEntries([["_id", found._id], ...keys.map((k) => [k, found[k]])]);
  };
  doc[path] = Array.isArray(doc[path]) ? doc[path].map(pick).filter(Boolean) : pick(doc[path]);
}

class JsonQuery {
  constructor(coll, filter, one) {
    Object.assign(this, { coll, filter: norm(filter ?? {}), one, pops: [], sorter: null, max: null });
  }
  populate(spec, select) {
    (Array.isArray(spec) ? spec : [select ? { path: spec, select } : spec]).forEach((s) => this.pops.push(s));
    return this;
  }
  sort(s) {
    this.sorter = s;
    return this;
  }
  limit(n) {
    this.max = n;
    return this;
  }
  select() {
    return this;
  }
  lean() {
    return this;
  }
  exec() {
    let rows = new Query(this.filter).find(data[this.coll]).all().map(clone);
    if (this.sorter) {
      const keys = Object.entries(this.sorter);
      rows.sort((a, b) => {
        for (const [k, dir] of keys) {
          const x = a[k] instanceof Date ? +a[k] : a[k];
          const y = b[k] instanceof Date ? +b[k] : b[k];
          if (x === y) continue;
          if (x == null) return 1;
          if (y == null) return -1;
          return (x < y ? -1 : 1) * (dir === -1 || dir === "desc" ? -1 : 1);
        }
        return 0;
      });
    }
    if (this.max) rows = rows.slice(0, this.max);
    rows.forEach((d) => this.pops.forEach((p) => populateOne(this.coll, d, p)));
    // Mongoose documents have save(); here it does nothing.
    rows.forEach((d) => Object.defineProperty(d, "save", { value: async () => d, enumerable: false }));
    return Promise.resolve(this.one ? (rows[0] ?? null) : rows);
  }
  then(ok, fail) {
    return this.exec().then(ok, fail);
  }
  catch(fail) {
    return this.exec().catch(fail);
  }
}

const isId = (v) => typeof v === "string" || (v && typeof v.toHexString === "function");
const noWrite = { acknowledged: true, matchedCount: 0, modifiedCount: 0 };
let fakeId = 0;

export function jsonModel(coll) {
  return {
    find: (f) => new JsonQuery(coll, f, false),
    findOne: (f) => new JsonQuery(coll, f, true),
    findById: (id) => new JsonQuery(coll, { _id: isId(id) ? String(id) : "__none__" }, true),
    exists: async (f) => (new Query(norm(f)).find(data[coll]).all()[0] ? { _id: true } : null),
    countDocuments: async (f = {}) => new Query(norm(f)).find(data[coll]).all().length,
    aggregate: async (pipeline) => mingoAggregate(data[coll], norm(pipeline)),
    // Writes are dropped: the demo shows a banner saying changes aren't saved.
    create: async (doc) => ({ ...doc, _id: `demo${++fakeId}`, createdAt: new Date() }),
    insertMany: async (docs) => docs,
    updateOne: async () => noWrite,
    updateMany: async () => noWrite,
  };
}
