import fs from "fs";
import path from "path";
import Banner from "../models/Banner.js";
import ApiError from "../utils/ApiError.js";
import { sendSuccess, getClientIp } from "../utils/response.js";
import { wrapAsync } from "../middlewares/error.js";
import logActivity from "../middlewares/audit.js";
import { upload } from "../middlewares/upload.js";

// Path stored in DB -> absolute file path
const absPath = (publicPath) =>
  path.resolve(process.cwd(), String(publicPath).replace(/^\/+/, "").replace(/^uploads[\\/]/, "uploads/"));

const removeFile = (publicPath) => {
  try {
    const p = absPath(publicPath);
    if (p.includes(`${path.sep}uploads${path.sep}`) && fs.existsSync(p)) fs.unlinkSync(p);
  } catch {
    /* best-effort cleanup */
  }
};

const log = (req, action, details) =>
  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action,
    entity: "Banner",
    entityId: details?.id,
    details,
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

// Public: active slides for the login page (no auth).
// Admin (via /teacher/banners, authenticated) sees inactive slides too.
export const listBanners = wrapAsync(async (req, res) => {
  const filter = req.user?.role === "admin" ? {} : { isActive: true };
  const banners = await Banner.find(filter).sort({ sortOrder: 1, createdAt: 1 }).lean();
  return sendSuccess(res, { banners }, "Banners fetched.");
});

// Admin: upload a new slide (goes to the bottom of the order)
export const createBanner = [
  upload.single("image"),
  wrapAsync(async (req, res) => {
    if (!req.file) throw ApiError.badRequest("Image file is required.");
    const last = await Banner.findOne({}).sort({ sortOrder: -1 }).lean();
    const banner = await Banner.create({
      image: `/uploads/banners/${req.file.filename}`,
      title: (req.body.title || "").trim(),
      sortOrder: (last?.sortOrder || 0) + 1,
    });
    log(req, "banner_created", { id: banner._id, image: banner.image });
    return sendSuccess(res, { banner }, "Slide added.", 201);
  }),
];

// Admin: replace image, rename, reorder or hide a slide
export const updateBanner = [
  upload.single("image"),
  wrapAsync(async (req, res) => {
    const banner = await Banner.findById(req.params.id);
    if (!banner) throw ApiError.notFound("Slide not found.");

    if (req.file) {
      const old = banner.image;
      banner.image = `/uploads/banners/${req.file.filename}`;
      removeFile(old);
    }
    if (req.body.title !== undefined) banner.title = String(req.body.title).trim();
    if (req.body.isActive !== undefined) banner.isActive = req.body.isActive === "true" || req.body.isActive === true;
    if (req.body.sortOrder !== undefined && req.body.move !== "true") {
      banner.sortOrder = Number(req.body.sortOrder) || 0;
    }
    await banner.save();

    // move=true: shift one position up/down among active slides
    if (req.body.move === "up" || req.body.move === "down") {
      const all = await Banner.find({}).sort({ sortOrder: 1, createdAt: 1 }).lean();
      const idx = all.findIndex((b) => String(b._id) === String(banner._id));
      const swapWith = req.body.move === "up" ? idx - 1 : idx + 1;
      if (idx >= 0 && swapWith >= 0 && swapWith < all.length) {
        const a = await Banner.findById(all[idx]._id);
        const b = await Banner.findById(all[swapWith]._id);
        const tmp = a.sortOrder;
        a.sortOrder = b.sortOrder;
        b.sortOrder = tmp;
        await a.save();
        await b.save();
      }
    }

    log(req, "banner_updated", { id: banner._id, move: req.body.move || undefined });
    const fresh = await Banner.findById(banner._id).lean();
    return sendSuccess(res, { banner: fresh }, "Slide updated.");
  }),
];

// Admin: delete a slide (and its file)
export const deleteBanner = wrapAsync(async (req, res) => {
  const banner = await Banner.findById(req.params.id);
  if (!banner) throw ApiError.notFound("Slide not found.");
  removeFile(banner.image);
  await banner.deleteOne();
  log(req, "banner_deleted", { id: req.params.id, image: banner.image });
  return sendSuccess(res, {}, "Slide deleted.");
});

export default { listBanners, createBanner, updateBanner, deleteBanner };
