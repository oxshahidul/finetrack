/**
 * Seed the first login-page slide (image/bu-university.jpeg).
 * Works with both local uploads and Cloudinary (see CLOUDINARY_URL).
 * Usage: npm run seed:banner   (from backend/)
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import Banner from "../models/Banner.js";
import { storeImage } from "../middlewares/upload.js";
import config from "../config/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(__dirname, "../../image/bu-university.jpeg");

await mongoose.connect(config.mongodbUri, { serverSelectionTimeoutMS: 10000 });

if (!fs.existsSync(src)) {
  console.error(`[ERROR] Source image not found: ${src}`);
  await mongoose.disconnect();
  process.exit(1);
}

const buffer = fs.readFileSync(src);
const fakeFile = { originalname: "bu-university.jpeg", buffer, mimetype: "image/jpeg" };
const { url, publicId } = await storeImage(fakeFile, "banners");

const existing = await Banner.findOne({ title: "Bangladesh University" }).lean();
if (existing) {
  await Banner.findByIdAndUpdate(existing._id, { image: url, publicId });
  console.log("[OK] First slide updated:", url);
} else {
  await Banner.create({ image: url, publicId, title: "Bangladesh University", sortOrder: 1, isActive: true });
  console.log("[OK] First slide created:", url);
}

await mongoose.disconnect();
console.log("DONE.");
