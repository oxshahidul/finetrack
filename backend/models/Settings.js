import mongoose from "mongoose";

// Singleton settings doc (only one row, _id fixed)
const settingsSchema = new mongoose.Schema(
  {
    institutionName: { type: String, default: "FineTrack Academy" },
    logo: { type: String, default: "" },
    currency: { type: String, default: "BDT" },
    currencySymbol: { type: String, default: "৳" },
    address: { type: String, default: "" },
    contactEmail: { type: String, default: "" },
    contactPhone: { type: String, default: "" },
    penaltyRules: {
      chocolatePerClassMiss: { type: Number, default: 1 },
      kacchiPerClassTestMiss: { type: Number, default: 1 },
      duckPerAPlus: { type: Number, default: 2 },
      moneyPerLabMiss: { type: Number, default: 2666.66 },
      presentationFee: { type: Number, default: 200 },
    },
    theme: { type: String, enum: ["light", "dark"], default: "light" },
    academicYear: { type: String, default: "2025-2026" },
  },
  { timestamps: true }
);

export default mongoose.model("Settings", settingsSchema);
