import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    tokenVersion: { type: Number, default: 0, min: 0 },
    role: {
      type: String,
      enum: ["employee", "manager", "hr", "admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor", "transport_manager", "bus_supervisor", "driver", "accountant", "accounting_manager", "receptionist", "security", "cleaner", "parent", "student", "nurse"],
      default: "employee",
    },
    language: {
      type: String,
      default: "en",
      trim: true,
    },
    jobTitle: {
      type: String,
      trim: true,
    },
    department: {
      type: String,
      trim: true,
    },
    specialties: {
      type: [String],
      default: [],
    },
    phone: {
      type: String,
      trim: true,
    },
    // Optional account-recovery security question. Only a bcrypt hash of the
    // normalized answer is stored; it is never returned by the API.
    securityQuestionId: { type: String, trim: true, default: "" },
    securityAnswerHash: { type: String, select: false, default: "" },
    securityQuestionAttempts: { type: Number, select: false, default: 0 },
    securityQuestionLockedUntil: { type: Date, select: false, default: null },
    // Preferred one-time-code length: 6 (recommended) or 4.
    otpLength: { type: Number, enum: [4, 6], default: 6 },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStudent", default: null, sparse: true, index: true },
    guardianId: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolGuardian", default: null, sparse: true, index: true },
    hireDate: {
      type: Date,
    },
    contractType: {
      type: String,
      trim: true,
    },
    contractEndDate: {
      type: Date,
    },
    salary: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ basic: 0, housingAllowance: 0, transportAllowance: 0, currency: "AED" }),
    },
    leaveBalance: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ annual: 0, sick: 0, emergency: 0 }),
    },
  },
  { timestamps: true }
);

export const userModel = mongoose.model("User", userSchema);
export default userModel;

