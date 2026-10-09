import ActivityLog from "../models/ActivityLog.js";

/**
 * Records an entry into the audit log.
 * Call this from controllers after a successful mutation.
 */
export async function logActivity({
  actor,
  actorModel,
  actorName,
  action,
  entity = "",
  entityId = null,
  details = {},
  ipAddress = "",
  userAgent = "",
}) {
  try {
    await ActivityLog.create({
      actor,
      actorModel,
      actorName,
      action,
      entity,
      entityId,
      details,
      ipAddress,
      userAgent,
    });
  } catch (err) {
    console.error("[AuditLog] Failed to record activity:", err.message);
  }
}

export default logActivity;
