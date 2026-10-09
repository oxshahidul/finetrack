import mongoose from "mongoose";

/**
 * Attendance Sheet
 *   Teacher marks P/A per student (+ optional A+ tick).
 *   Sheets are saved as `draft` first; confirming a draft generates
 *   penalties (absent -> type penalty, A+ tick -> a_plus).
 */
const markSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    studentName: { type: String, default: "" },
    studentIdNo: { type: String, default: "" },
    status: { type: String, enum: ["P", "A"], default: "P" },
    aPlus: { type: Boolean, default: false },
  },
  { _id: false }
);

const attendanceSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, index: true },
    type: {
      type: String,
      enum: ["class", "class_test", "lab", "presentation"],
      required: true,
      index: true,
    },
    department: { type: String, default: "", index: true },
    semester: { type: Number },
    batch: { type: String, default: "", index: true },
    subject: { type: String, default: "" },
    course: { type: String, default: "" },
    remarks: { type: String, default: "" },
    status: { type: String, enum: ["draft", "confirmed"], default: "draft", index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", required: true },
    teacherName: { type: String, required: true },
    marks: { type: [markSchema], default: [] },
    penalties: [{ type: mongoose.Schema.Types.ObjectId, ref: "Penalty" }],
    confirmedAt: { type: Date },
  },
  { timestamps: true }
);

attendanceSchema.index({ date: -1, type: 1 });

export default mongoose.model("Attendance", attendanceSchema);
