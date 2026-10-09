import mongoose from "mongoose";

const customPenaltySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    description: { type: String, default: "" },
    // kind determines how the penalty is calculated
    kind: {
      type: String,
      enum: ["money", "chocolate", "kacchi", "duck", "a_plus", "presentation_fee"],
      default: "money",
    },
    defaultAmount: { type: Number, default: 0 },
    defaultQuantity: { type: Number, default: 1 },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", required: true },
  },
  { timestamps: true }
);

export default mongoose.model("CustomPenalty", customPenaltySchema);
