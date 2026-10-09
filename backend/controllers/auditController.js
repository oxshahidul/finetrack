import ActivityLog from "../models/ActivityLog.js";
import { sendSuccess, sendPaginated } from "../utils/response.js";
import { wrapAsync } from "../middlewares/error.js";

export const listAuditLogs = wrapAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
  const filter = {};
  if (req.query.action) filter.action = req.query.action;
  if (req.query.actor) filter.actor = req.query.actor;
  if (req.query.fromDate || req.query.toDate) {
    filter.createdAt = {};
    if (req.query.fromDate) filter.createdAt.$gte = new Date(req.query.fromDate);
    if (req.query.toDate) filter.createdAt.$lte = new Date(req.query.toDate);
  }
  const [items, total] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    ActivityLog.countDocuments(filter),
  ]);
  return sendPaginated(res, { items, total, page, limit, message: "Audit logs fetched." });
});

export const auditStats = wrapAsync(async (req, res) => {
  const totalActions = await ActivityLog.countDocuments({});
  const byAction = await ActivityLog.aggregate([
    { $group: { _id: "$action", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  const byActor = await ActivityLog.aggregate([
    { $group: { _id: { actor: "$actor", model: "$actorModel", name: "$actorName" }, count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
  ]);
  return sendSuccess(res, { totalActions, byAction, byActor }, "Audit stats.");
});

export default { listAuditLogs, auditStats };
