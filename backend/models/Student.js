import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    studentId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: { type: String, required: true, select: false },
    phone: { type: String, default: "" },
    photo: { type: String, default: "" },
    department: { type: String, required: true, index: true },
    semester: { type: Number, required: true, min: 1, max: 12, index: true },
    batch: { type: String, required: true, index: true },
    rollNumber: { type: String, default: "" },
    status: { type: String, enum: ["active", "inactive", "graduated"], default: "active", index: true },
    lastLogin: { type: Date },
    // Aggregated penalty summary (kept in sync via service layer)
    summary: {
      chocolate: { type: Number, default: 0 },
      kacchi: { type: Number, default: 0 },
      duck: { type: Number, default: 0 },
      money: { type: Number, default: 0 },
      presentationFee: { type: Number, default: 0 },
      totalDue: { type: Number, default: 0 },
      totalPaid: { type: Number, default: 0 },
      aPlusCount: { type: Number, default: 0 },
    },
    passwordResetToken: { type: String, default: null },
    passwordResetExpires: { type: Date, default: null },
  },
  { timestamps: true }
);

studentSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

studentSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

studentSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  return obj;
};

export default mongoose.model("Student", studentSchema);
