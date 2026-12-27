import mongoose from "mongoose";
const schoolTimetableSchema = new mongoose.Schema({
  classroom: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolClass", required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolSubject", required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  academicYear: { type: String, required: true, trim: true },
  dayOfWeek: { type: String, enum: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], required: true },
  startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  endTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  room: { type: String, trim: true, default: "" },
}, { timestamps: true });
schoolTimetableSchema.index({ classroom: 1, academicYear: 1, dayOfWeek: 1, startTime: 1 }, { unique: true });
export const schoolTimetableModel = mongoose.model("SchoolTimetable", schoolTimetableSchema);

