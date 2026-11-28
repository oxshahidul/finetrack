import mongoose from "mongoose";

/**
 * Master data — admin-managed dropdown options:
 *   department: value e.g. "CSE"
 *   semester:   value e.g. "3"
 *   batch:      value e.g. "CSE-68", department "CSE"
 *   subject:    value e.g. "Data Structures", code = course code e.g. "CSE-201", department "CSE"
 */
const masterSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["department", "semester", "batch", "subject"],
      required: true,
      index: true,
    },
    value: { type: String, required: true, trim: true },
    code: { type: String, default: "", trim: true },
    department: { type: String, default: "", trim: true, index: true },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

masterSchema.index({ type: 1, value: 1 }, { unique: true });

export default mongoose.model("Master", masterSchema);
