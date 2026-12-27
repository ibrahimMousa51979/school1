import mongoose from "mongoose";

const schoolCalendarEventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    titleAr: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    descriptionAr: { type: String, trim: true, default: "" },
    type: {
      type: String,
      enum: ["holiday", "exam", "event", "break", "parent_teacher", "sports", "other"],
      default: "event",
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    allDay: { type: Boolean, default: true },
    academicYear: { type: String, required: true, trim: true },
    targetStages: [{ type: mongoose.Schema.Types.ObjectId, ref: "SchoolStage" }],
    targetClassrooms: [{ type: mongoose.Schema.Types.ObjectId, ref: "SchoolClass" }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    location: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

schoolCalendarEventSchema.index({ startDate: 1, endDate: 1 });
schoolCalendarEventSchema.index({ academicYear: 1, type: 1 });

export const schoolCalendarEventModel =
  mongoose.models.SchoolCalendarEvent ||
  mongoose.model("SchoolCalendarEvent", schoolCalendarEventSchema);