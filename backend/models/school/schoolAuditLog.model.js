import mongoose from "mongoose";

const schoolAuditLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    action: { type: String, required: true, trim: true },
    entity: { type: String, required: true, trim: true },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    changes: { type: mongoose.Schema.Types.Mixed, default: {} },
    ipAddress: { type: String, trim: true, default: "" },
    userAgent: { type: String, trim: true, default: "" },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

schoolAuditLogSchema.index({ entity: 1, entityId: 1 });
schoolAuditLogSchema.index({ timestamp: -1 });

export const schoolAuditLogModel =
  mongoose.models.SchoolAuditLog ||
  mongoose.model("SchoolAuditLog", schoolAuditLogSchema);