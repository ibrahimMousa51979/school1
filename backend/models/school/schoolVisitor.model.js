import mongoose from "mongoose";
const schoolVisitorSchema = new mongoose.Schema({
  visitorNumber: { type: String, required: true, unique: true },
  fullName: { type: String, required: true, trim: true },
  phone: { type: String, trim: true, default: "" },
  organization: { type: String, trim: true, default: "" },
  purpose: { type: String, required: true, trim: true },
  host: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  student: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStudent", default: null },
  enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  checkedInAt: { type: Date, default: Date.now },
  checkedOutAt: { type: Date, default: null },
  status: { type: String, enum: ["inside", "checked_out"], default: "inside" },
  badgeReturned: { type: Boolean, default: false },
}, { timestamps: true });
schoolVisitorSchema.index({ status: 1, checkedInAt: -1 });
export const schoolVisitorModel = mongoose.model("SchoolVisitor", schoolVisitorSchema);

