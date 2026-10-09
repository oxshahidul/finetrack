import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    penalty: { type: mongoose.Schema.Types.ObjectId, ref: "Penalty", default: null, index: true },
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", required: true },
    teacherName: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    paymentType: { type: String, enum: ["partial", "full"], default: "full" },
    method: {
      type: String,
      enum: ["cash", "bkash", "nagad", "rocket", "bank"],
      required: true,
      index: true,
    },
    transactionId: { type: String, default: "" },
    paymentDate: { type: Date, default: Date.now, index: true },
    receiptNo: { type: String, required: true, unique: true, index: true },
    note: { type: String, default: "" },
  },
  { timestamps: true }
);

paymentSchema.index({ student: 1, paymentDate: -1 });

export default mongoose.model("Payment", paymentSchema);
