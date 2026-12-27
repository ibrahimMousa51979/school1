import mongoose from "mongoose";

// Facilities & equipment inventory: sports field/PE gear, chemistry and
// physics lab equipment, music instruments, and anything else the school owns.
export const facilityCategories = ["sports", "lab_chemistry", "lab_physics", "music", "other"];
export const facilityConditions = ["excellent", "good", "needs_maintenance", "damaged", "out_of_service"];

const schoolFacilityItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: facilityCategories, required: true, index: true },
    quantity: { type: Number, required: true, min: 0, default: 1 },
    condition: { type: String, enum: facilityConditions, default: "good" },
    location: { type: String, trim: true, default: "" },
    responsible: { type: String, trim: true, default: "" },
    notes: { type: String, trim: true, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

schoolFacilityItemSchema.index({ category: 1, name: 1 });

export const schoolFacilityItemModel =
  mongoose.models.SchoolFacilityItem || mongoose.model("SchoolFacilityItem", schoolFacilityItemSchema);
