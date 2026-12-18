// Local MongoDB for development without installing mongod. Data persists in .data/ (git-ignored).
import { mkdirSync } from "node:fs";
import { MongoMemoryServer } from "mongodb-memory-server";

mkdirSync(".data", { recursive: true });
const server = await MongoMemoryServer.create({
  instance: { port: 27017, dbPath: ".data", storageEngine: "wiredTiger" },
});
console.log(`MongoDB running at ${server.getUri()} (Ctrl+C to stop)`);
const stop = async () => {
  await server.stop({ doCleanup: false });
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
