import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import { randomUUID } from "node:crypto";
const replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
process.env.MONGODB_URI = replica.getUri("pharmacare_demo");
process.env.BOOTSTRAP_KEY = randomUUID();
console.log("Temporary owner setup key", process.env.BOOTSTRAP_KEY);
console.log("Open http://127.0.0.1:" + (process.env.PORT || 4200));
await import("./server.js");
process.once("SIGINT", async () => {
  await replica.stop();
  process.exit();
});
