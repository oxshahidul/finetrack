/**
 * Copy all FineTrack data from local MongoDB to MongoDB Atlas.
 * No mongodump/mongorestore tools required — uses the bundled mongodb driver.
 *
 * Usage (from backend/):
 *   $env:ATLAS_URI = "mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/finetrack?retryWrites=true&w=majority"
 *   node scripts/migrate-to-atlas.mjs
 */
import { MongoClient } from "mongodb";
import config from "../config/index.js";

const sourceUri = process.env.SOURCE_MONGODB_URI || config.mongodbUri; // local
const targetUri = process.env.ATLAS_URI; // Atlas
if (!targetUri) {
  console.error("[ERROR] Set ATLAS_URI environment variable to your Atlas connection string.");
  process.exit(1);
}

// Collections to copy (all app data). Banners are skipped — run `npm run seed:banner`
// on the live backend so images are uploaded to Cloudinary instead of local paths.
const COLLECTIONS = [
  "students", "teachers", "penalties", "payments", "attendances",
  "notices", "masters", "custompenalties", "settings", "activitylogs",
];

const source = new MongoClient(sourceUri, { serverSelectionTimeoutMS: 10000 });
const target = new MongoClient(targetUri, { serverSelectionTimeoutMS: 15000 });

try {
  await source.connect();
  await target.connect();
  console.log("[OK] Connected to source and Atlas.");

  const srcDb = source.db("finetrack");
  const dstDb = target.db("finetrack");
  const summary = {};

  for (const name of COLLECTIONS) {
    const docs = await srcDb.collection(name).find({}).toArray();
    const dst = dstDb.collection(name);
    await dst.deleteMany({}); // fresh copy — avoid duplicate-key errors
    if (docs.length) await dst.insertMany(docs, { ordered: false });
    summary[name] = docs.length;
    console.log(`  ${name}: ${docs.length}`);
  }

  console.log("MIGRATION SUMMARY:", JSON.stringify(summary, null, 2));
  console.log("[OK] Done. Skipped banners (run npm run seed:banner on Render Shell).");
} catch (err) {
  console.error("[ERROR]", err.message);
  process.exitCode = 1;
} finally {
  await source.close();
  await target.close();
}
