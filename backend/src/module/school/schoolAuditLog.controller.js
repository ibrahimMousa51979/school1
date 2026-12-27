import { schoolAuditLogModel } from "../../../models/school/schoolAuditLog.model.js";

function handleError(res, error, fallback) {
  return res.status(error.statusCode || 500).json({ message: error.statusCode ? error.message : fallback });
}

export const listAuditLogs = async (req, res) => {
  try {
    const { user, entity, action, from, to, limit = 100 } = req.query || {};
    const filter = {};

    if (user) filter.user = user;
    if (entity) filter.entity = entity;
    if (action) filter.action = action;
    if (from || to) {
      filter.timestamp = {};
      if (from) filter.timestamp.$gte = new Date(from);
      if (to) filter.timestamp.$lte = new Date(to);
    }

    const logs = await schoolAuditLogModel.find(filter)
      .populate("user", "name email employeeId role")
      .sort({ timestamp: -1 })
      .limit(Math.min(Math.max(Number(limit) || 100, 1), 500));

    return res.json({ auditLogs: logs });
  } catch (error) {
    return handleError(res, error, "Unable to load audit logs.");
  }
};