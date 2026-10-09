import mongoose from "mongoose";

const noticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true },
    type: {
      type: String,
      enum: ["announcement", "fine_added", "payment_updated", "fine_removed", "general"],
      default: "announcement",
      index: true,
    },
    audience: {
      type: String,
      enum: ["all", "student", "department", "semester", "batch"],
      default: "all",
    },
    targetStudent: { type: mongoose.Schema.Types.ObjectId, ref: "Student", default: null },
    targetDepartment: { type: String, default: "" },
    targetSemester: { type: Number, default: null },
    targetBatch: { type: String, default: "" },
    sentBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", required: true },
    isRead: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student" }],
    isPinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

noticeSchema.index({ audience: 1, createdAt: -1 });
noticeSchema.index({ targetStudent: 1, createdAt: -1 });

export default mongoose.model("Notice", noticeSchema);
