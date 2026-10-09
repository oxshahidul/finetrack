import mongoose from "mongoose";

/**
 * Penalty Types (rule engine)
 *   class_miss   -> chocolate (1 per miss)
 *   class_test_miss -> kacchi (1 per miss)
 *   a_plus       -> duck (2 per A+)
 *   lab_miss     -> money (BDT 2666.66 per miss)
 *   presentation_fee -> money (BDT 200 per event)
 *   custom       -> custom penalty created by teacher (amount or counts)
 */
const penaltySchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", required: true, index: true },
    teacherName: { type: String, required: true },
    type: {
      type: String,
      enum: ["class_miss", "class_test_miss", "a_plus", "lab_miss", "presentation_fee", "custom"],
      required: true,
      index: true,
    },
    customPenalty: { type: String, default: "" }, // label for custom penalties
    subject: { type: String, default: "" },
    course: { type: String, default: "" },
    semester: { type: Number, required: true, index: true },
    batch: { type: String, required: true, index: true },
    department: { type: String, required: true, index: true },
    reason: { type: String, default: "" },
    remarks: { type: String, default: "" },
    date: { type: Date, default: Date.now, index: true },

    quantity: { type: Number, default: 1, min: 1 },

    // Computed outcomes (auto-calculated)
    chocolate: { type: Number, default: 0 },
    kacchi: { type: Number, default: 0 },
    duck: { type: Number, default: 0 },
    money: { type: Number, default: 0 },
    presentationFee: { type: Number, default: 0 },
    aPlusCount: { type: Number, default: 0 },
    amount: { type: Number, default: 0 }, // total money value (lab + presentation + custom money)

    status: { type: String, enum: ["pending", "partial", "paid"], default: "pending", index: true },
    paidAmount: { type: Number, default: 0 },
    dueAmount: { type: Number, default: 0 },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

penaltySchema.index({ student: 1, date: -1 });
penaltySchema.index({ type: 1, date: -1 });
penaltySchema.index({ department: 1, semester: 1 });

export default mongoose.model("Penalty", penaltySchema);
