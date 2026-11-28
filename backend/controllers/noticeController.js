import Notice from "../models/Notice.js";
import Student from "../models/Student.js";
import ApiError from "../utils/ApiError.js";
import { sendSuccess, sendPaginated, getClientIp } from "../utils/response.js";
import { wrapAsync } from "../middlewares/error.js";
import logActivity from "../middlewares/audit.js";

export const listNotices = wrapAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));

  // For students, scope to their audience groups
  let filter = {};
  if (req.user.role === "student") {
    const s = await Student.findById(req.user._id).lean();
    filter = {
      $or: [
        { audience: "all" },
        { audience: "student", targetStudent: s._id },
        { audience: "department", targetDepartment: s.department },
        { audience: "semester", targetSemester: s.semester },
        { audience: "batch", targetBatch: s.batch },
      ],
    };
  }
  if (req.query.type) filter.type = req.query.type;

  const [items, total] = await Promise.all([
    Notice.find(filter).populate("sentBy", "name").sort({ isPinned: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Notice.countDocuments(filter),
  ]);
  return sendPaginated(res, { items, total, page, limit, message: "Notices fetched." });
});

export const createNotice = wrapAsync(async (req, res) => {
  const { title, body, type, audience, targetDepartment, targetSemester, targetBatch, isPinned } = req.body;
  if (!title || !body) throw ApiError.badRequest("Title and body are required.");
  const notice = await Notice.create({
    title, body,
    type: type || "announcement",
    audience: audience || "all",
    targetDepartment: targetDepartment || "",
    targetSemester: targetSemester || null,
    targetBatch: targetBatch || "",
    sentBy: req.user._id,
    isPinned: !!isPinned,
  });
  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "notice_sent",
    entity: "Notice",
    entityId: notice._id,
    details: { title, audience },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });
  return sendSuccess(res, { notice }, "Notice created.", 201);
});

export const deleteNotice = wrapAsync(async (req, res) => {
  const notice = await Notice.findByIdAndDelete(req.params.id);
  if (!notice) throw ApiError.notFound("Notice not found.");
  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "notice_deleted",
    entity: "Notice",
    entityId: notice._id,
    details: { title: notice.title },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });
  return sendSuccess(res, {}, "Notice deleted.");
});

export const deleteAllNotices = wrapAsync(async (req, res) => {
  const result = await Notice.deleteMany({});
  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "notices_all_deleted",
    entity: "Notice",
    details: { count: result.deletedCount },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });
  return sendSuccess(res, { deleted: result.deletedCount }, `${result.deletedCount} notice(s) deleted.`);
});

export const markNoticeRead = wrapAsync(async (req, res) => {
  const notice = await Notice.findById(req.params.id);
  if (!notice) throw ApiError.notFound("Notice not found.");
  if (req.user.role === "student") {
    if (!notice.isRead.map((id) => id.toString()).includes(req.user._id.toString())) {
      notice.isRead.push(req.user._id);
      await notice.save();
    }
  }
  return sendSuccess(res, {}, "Notice marked as read.");
});

export default { listNotices, createNotice, deleteNotice, deleteAllNotices, markNoticeRead };
