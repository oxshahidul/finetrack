import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";
import rateLimit from "express-rate-limit";

import config from "./config/index.js";
import connectDB from "./config/db.js";
import routes from "./routes/index.js";
import { notFound, errorHandler } from "./middlewares/error.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Trust proxy (for accurate IP behind reverse proxy)
app.set("trust proxy", 1);

// Security
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: config.clientUrl,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  })
);

// Body parsers
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());
app.use(compression());

// Logging
if (config.env !== "test") app.use(morgan(config.env === "production" ? "combined" : "dev"));

// Global rate limit
app.use(
  rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many requests. Please slow down." },
  })
);

// Static files (uploaded photos)
app.use("/uploads", express.static(path.resolve(__dirname, config.upload.dir)));

// Health
app.get("/api/health", (_req, res) => res.json({ success: true, message: "FineTrack API is healthy." }));

// API routes
app.use("/api", routes);

// 404
app.use(notFound);

// Error handler
app.use(errorHandler);

// Start
const PORT = config.port;
connectDB().then(() => {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[FineTrack API] Listening on http://0.0.0.0:${PORT} (${config.env})`);
  });
});

process.on("unhandledRejection", (err) => {
  console.error("[UnhandledRejection]", err);
});
process.on("uncaughtException", (err) => {
  console.error("[UncaughtException]", err);
  process.exit(1);
});
