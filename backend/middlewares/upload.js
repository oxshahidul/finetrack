import multer from "multer";
import path from "path";
import fs from "fs";
import config from "../config/index.js";

const baseDir = path.resolve(config.upload.dir);
["students", "penalties", "banners"].forEach((d) => {
  const p = path.join(baseDir, d);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let dir = "students";
    if (file.fieldname === "penaltyAttachment") dir = "penalties";
    if (file.fieldname === "image") dir = "banners";
    const full = path.join(baseDir, dir);
    cb(null, full);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, unique);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp|pdf|xlsx|xls|csv/;
  const ext = path.extname(file.originalname).toLowerCase().replace(".", "");
  if (allowed.test(ext) || allowed.test(file.mimetype.split("/")[1])) {
    cb(null, true);
  } else {
    cb(new Error("Unsupported file type."), false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: config.upload.maxFileSize },
});

export default upload;
