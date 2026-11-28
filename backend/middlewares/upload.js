import multer from "multer";
import path from "path";
import fs from "fs";
import { v2 as cloudinary } from "cloudinary";
import config from "../config/index.js";

const baseDir = path.resolve(config.upload.dir);
["students", "penalties", "banners"].forEach((d) => {
  const p = path.join(baseDir, d);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});

// Cloudinary reads CLOUDINARY_URL from the environment automatically.
const cloudEnabled = () => Boolean(config.upload.cloudinaryUrl);
if (cloudEnabled()) cloudinary.config({ secure: true });

// ---------- shared file filter / limits ----------
const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp|pdf|xlsx|xls|csv/;
  const ext = path.extname(file.originalname).toLowerCase().replace(".", "");
  if (allowed.test(ext) || allowed.test(file.mimetype.split("/")[1])) {
    cb(null, true);
  } else {
    cb(new Error("Unsupported file type."), false);
  }
};
const limits = { fileSize: config.upload.maxFileSize };

// ---------- disk storage (Excel imports, local dev) ----------
const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    let dir = "students";
    if (file.fieldname === "penaltyAttachment") dir = "penalties";
    if (file.fieldname === "image") dir = "banners";
    const full = path.join(baseDir, dir);
    cb(null, full);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

export const upload = multer({ storage: diskStorage, fileFilter, limits });

// ---------- memory storage (images that must survive on serverless hosts) ----------
export const uploadImage = multer({ storage: multer.memoryStorage(), fileFilter, limits });

/**
 * Store an uploaded image and return { url, publicId }.
 * - With CLOUDINARY_URL: uploads the buffer to Cloudinary, returns https URL + public ID.
 * - Without it: writes to local uploads/ (original behaviour, works in Docker/local).
 */
export async function storeImage(file, folder = "banners") {
  if (!file) throw new Error("No file provided.");

  if (cloudEnabled()) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: `finetrack/${folder}`, resource_type: "image" },
        (err, res) => (err ? reject(err) : resolve(res))
      );
      stream.end(file.buffer);
    });
    return { url: result.secure_url, publicId: result.public_id };
  }

  const ext = path.extname(file.originalname).toLowerCase();
  const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
  const full = path.join(baseDir, folder, filename);
  fs.writeFileSync(full, file.buffer);
  return { url: `/uploads/${folder}/${filename}`, publicId: "" };
}

/** Delete a previously stored image (Cloudinary when remote, local file otherwise). */
export async function removeImage(url, publicId = "") {
  if (!url) return;
  try {
    if (cloudEnabled() && (publicId || String(url).startsWith("http"))) {
      const id = publicId || extractCloudinaryId(url);
      if (id) await cloudinary.uploader.destroy(id);
      return;
    }
    const p = path.resolve(process.cwd(), String(url).replace(/^\/+/, ""));
    if (p.includes(`${path.sep}uploads${path.sep}`) && fs.existsSync(p)) fs.unlinkSync(p);
  } catch {
    /* best-effort cleanup */
  }
}

function extractCloudinaryId(url) {
  const m = String(url).match(/\/upload\/(?:v\d+\/)?(.+?)\.[^.]+$/);
  return m ? m[1] : "";
}

export default upload;
