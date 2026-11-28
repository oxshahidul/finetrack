import mongoose from "mongoose";

/**
 * Login-page slideshow images (admin managed).
 * image: public path e.g. "/uploads/banners/xxx.jpg"
 */
const bannerSchema = new mongoose.Schema(
  {
    image: { type: String, required: true, trim: true },
    // Cloudinary public ID (only when CLOUDINARY_URL is used; enables remote delete)
    publicId: { type: String, default: "" },
    title: { type: String, default: "", trim: true },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export default mongoose.model("Banner", bannerSchema);
