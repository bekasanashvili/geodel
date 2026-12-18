import mongoose from "mongoose";

const cached = (global._mongoose ||= { promise: null });

// Reuses one connection across hot reloads and serverless invocations.
export async function db() {
  if (process.env.DATA_SOURCE === "json") return;
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set");
  cached.promise ||= mongoose.connect(process.env.MONGODB_URI).catch((e) => {
    cached.promise = null;
    throw e;
  });
  return cached.promise;
}
