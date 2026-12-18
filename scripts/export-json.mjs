// Dumps the local MongoDB (after `npm run mock`) to data/demo.json for the read-only
// demo deployment (DATA_SOURCE=json). Run: node --env-file=.env.local scripts/export-json.mjs
import { writeFileSync } from "node:fs";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

if (!process.env.MOCK_PASSWORD) throw new Error("MOCK_PASSWORD is not set");
await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;
// ObjectIds become strings, dates ISO strings.
const plain = (v) => JSON.parse(JSON.stringify(v));

const out = {};
for (const name of ["users", "zones", "settings", "parcels", "transactions"]) {
  out[name] = plain(await db.collection(name).find({}, { projection: { __v: 0 } }).toArray());
}
// Only mock accounts and the admin are published, and every one gets the mock password,
// so no real password hash leaves this machine.
const mockHash = await bcrypt.hash(process.env.MOCK_PASSWORD, 10);
out.users = out.users
  .filter((u) => u.phone.startsWith("5550000") || (u.role === "admin" && u.phone === process.env.ADMIN_PHONE))
  .map((u) => ({ ...u, passwordHash: mockHash }));
const ids = new Set(out.users.map((u) => u._id));
out.parcels = out.parcels.filter((p) => ids.has(p.sender));
out.transactions = out.transactions.filter((t) => ids.has(t.user));

writeFileSync("data/demo.json", JSON.stringify(out));
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.length}`).join(", "));
await mongoose.disconnect();
