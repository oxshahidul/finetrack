import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../.env") });

// Cloudinary parses CLOUDINARY_URL at import time and throws on malformed values.
// Normalize it here (before any cloudinary import) so bad env values never crash the server.
const normalizeCloudinaryUrl = () => {
  let raw = String(process.env.CLOUDINARY_URL || "").trim();
  raw = raw.replace(/^CLOUDINARY_URL\s*=/i, "").trim();
  if (!/^cloudinary:\/\/[^:]+:[^@]+@[^\s@]+$/.test(raw)) {
    delete process.env.CLOUDINARY_URL;
    return "";
  }
  process.env.CLOUDINARY_URL = raw;
  return raw;
};
const cloudinaryUrl = normalizeCloudinaryUrl();

const config = {
  env: process.env.NODE_ENV || "development",
  port: parseInt(process.env.PORT || "5000", 10),
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  mongodbUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/finetrack",
  jwt: {
    secret: process.env.JWT_SECRET || "dev_secret_change_me",
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "30d",
  },
  upload: {
    dir: process.env.UPLOAD_DIR || "uploads",
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || "5242880", 10),
    // Set only when normalized CLOUDINARY_URL is valid; otherwise local uploads.
    cloudinaryUrl,
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10),
    max: parseInt(process.env.RATE_LIMIT_MAX || "300", 10),
  },
  seed: {
    adminEmail: process.env.SEED_ADMIN_EMAIL || "admin@finetrack.edu",
    adminPassword: process.env.SEED_ADMIN_PASSWORD || "Admin@123",
  },
};

export default config;
