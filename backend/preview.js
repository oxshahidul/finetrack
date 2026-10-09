// Preview mode entry — uses MongoDB Memory Server so the app runs without a system MongoDB install.
import { MongoMemoryServer } from "mongodb-memory-server";

console.log("[Preview] Starting MongoDB Memory Server (downloads binary on first run, may take a minute)...");
const mongod = await MongoMemoryServer.create({ instance: { port: 27117 } });
const uri = mongod.getUri();
console.log("[Preview] In-memory MongoDB ready at:", uri);

// Set the URI in the environment BEFORE any config module reads it
process.env.MONGODB_URI = uri;
process.env.PREVIEW_MODE = "true";

// Dynamic imports so config picks up the new MONGODB_URI
const { connectDB } = await import("./config/db.js");
const Teacher = (await import("./models/Teacher.js")).default;
const Student = (await import("./models/Student.js")).default;
const { runSeedInline } = await import("./seed/inline.js");

await connectDB();
const studentCount = await Student.countDocuments();
if (studentCount === 0) {
  console.log("[Preview] Database empty — seeding demo data...");
  await runSeedInline();
  console.log("[Preview] Seed complete. Starting server...");
} else {
  console.log(`[Preview] Already seeded (${studentCount} students). Starting server...`);
}

// Now start the Express server (without exiting)
await import("./server.js");

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("[Preview] Shutting down...");
  try { await mongod.stop(); } catch {}
  process.exit(0);
});
process.on("SIGTERM", async () => {
  try { await mongod.stop(); } catch {}
  process.exit(0);
});
