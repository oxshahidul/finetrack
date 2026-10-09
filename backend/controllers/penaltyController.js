import Penalty from "../models/Penalty.js";
import Student from "../models/Student.js";
import CustomPenalty from "../models/CustomPenalty.js";
import ApiError from "../utils/ApiError.js";
import { sendSuccess, sendPaginated, getClientIp } from "../utils/response.js";
import { wrapAsync } from "../middlewares/error.js";
import logActivity from "../middlewares/audit.js";
import { computePenalty, getActiveRules } from "../utils/penaltyEngine.js";
import { recomputeStudent } from "../services/recompute.js";
import Notice from "../models/Notice.js";

const parseFilters = (q) => {
  const filter = {};
  if (q.search) {
    const rx = new RegExp(q.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ reason: rx }, { subject: rx }, { course: rx }, { remarks: rx }, { customPenalty: rx }];
  }
  if (q.studentId) filter.student = q.studentId;
  if (q.type) filter.type = q.type;
  if (q.department) filter.department = q.department;
  if (q.semester) filter.semester = Number(q.semester);
  if (q.batch) filter.batch = q.batch;
  if (q.status) filter.status = q.status;
  if (q.teacherId) filter.assignedBy = q.teacherId;
  if (q.fromDate || q.toDate) {
    filter.date = {};
    if (q.fromDate) filter.date.$gte = new Date(q.fromDate);
    if (q.toDate) filter.date.$lte = new Date(q.toDate);
  }
  if (q.isActive !== undefined) filter.isActive = q.isActive === "true";
  return filter;
};

export const listPenalties = wrapAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const sortField = req.query.sortBy || "date";
  const sortOrder = req.query.sortOrder === "asc" ? 1 : -1;
  const filter = parseFilters(req.query);

  const [items, total] = await Promise.all([
    Penalty.find(filter)
      .populate("student", "name studentId department semester batch photo")
      .populate("assignedBy", "name")
      .sort({ [sortField]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Penalty.countDocuments(filter),
  ]);

  return sendPaginated(res, { items, total, page, limit, message: "Penalties fetched." });
});

export const getPenalty = wrapAsync(async (req, res) => {
  const penalty = await Penalty.findById(req.params.id)
    .populate("student", "name studentId department semester batch photo")
    .populate("assignedBy", "name");
  if (!penalty) throw ApiError.notFound("Penalty not found.");
  return sendSuccess(res, { penalty }, "Penalty fetched.");
});

export const createPenalty = wrapAsync(async (req, res) => {
  const body = req.body;
  const student = await Student.findById(body.studentId);
  if (!student) throw ApiError.notFound("Student not found.");

  const rules = await getActiveRules();
  let customKind = undefined;
  let customAmount = 0;
  let customLabel = "";

  if (body.type === "custom") {
    if (body.customPenaltyId) {
      const cp = await CustomPenalty.findById(body.customPenaltyId);
      if (!cp) throw ApiError.notFound("Custom penalty template not found.");
      customKind = cp.kind;
      customAmount = cp.defaultAmount || body.amount || 0;
      customLabel = cp.name;
    } else {
      customKind = body.customKind || "money";
      customAmount = body.amount || 0;
      customLabel = body.customPenalty || "Custom Penalty";
    }
  }

  const qty = Number(body.quantity) || 1;
  const computed = computePenalty({
    type: body.type,
    quantity: qty,
    customKind,
    customAmount,
  }, rules);

  const penalty = await Penalty.create({
    student: student._id,
    assignedBy: req.user._id,
    teacherName: req.user.name,
    type: body.type,
    customPenalty: customLabel,
    subject: body.subject || "",
    course: body.course || "",
    semester: student.semester,
    batch: student.batch,
    department: student.department,
    reason: body.reason || "",
    remarks: body.remarks || "",
    date: body.date ? new Date(body.date) : new Date(),
    quantity: qty,
    ...computed,
    dueAmount: computed.amount,
  });

  await recomputeStudent(student._id);

  // Notify the student
  await Notice.create({
    title: `New penalty assigned: ${humanType(body.type, customLabel)}`,
    body: body.reason || `You have been assigned a ${humanType(body.type, customLabel)} penalty.`,
    type: "fine_added",
    audience: "student",
    targetStudent: student._id,
    sentBy: req.user._id,
  });

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "penalty_added",
    entity: "Penalty",
    entityId: penalty._id,
    details: { student: student.name, type: body.type, amount: computed.amount },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, { penalty }, "Penalty assigned.", 201);
});

export const bulkCreatePenalties = wrapAsync(async (req, res) => {
  const { studentIds, ...body } = req.body;
  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    throw ApiError.badRequest("studentIds array required.");
  }
  const rules = await getActiveRules();
  let customKind, customAmount, customLabel = "";
  if (body.type === "custom") {
    if (body.customPenaltyId) {
      const cp = await CustomPenalty.findById(body.customPenaltyId);
      if (!cp) throw ApiError.notFound("Custom penalty template not found.");
      customKind = cp.kind;
      customAmount = cp.defaultAmount || body.amount || 0;
      customLabel = cp.name;
    } else {
      customKind = body.customKind || "money";
      customAmount = body.amount || 0;
      customLabel = body.customPenalty || "Custom Penalty";
    }
  }

  const qty = Number(body.quantity) || 1;
  const computed = computePenalty({ type: body.type, quantity: qty, customKind, customAmount }, rules);

  const docs = [];
  for (const id of studentIds) {
    const student = await Student.findById(id);
    if (!student) continue;
    docs.push({
      student: student._id,
      assignedBy: req.user._id,
      teacherName: req.user.name,
      type: body.type,
      customPenalty: customLabel,
      subject: body.subject || "",
      course: body.course || "",
      semester: student.semester,
      batch: student.batch,
      department: student.department,
      reason: body.reason || "",
      remarks: body.remarks || "",
      date: body.date ? new Date(body.date) : new Date(),
      quantity: qty,
      ...computed,
      dueAmount: computed.amount,
    });
  }
  if (docs.length === 0) throw ApiError.badRequest("No valid students found.");
  const inserted = await Penalty.insertMany(docs);
  for (const d of docs) await recomputeStudent(d.student);
  await Notice.create({
    title: `Bulk penalty: ${humanType(body.type, customLabel)}`,
    body: body.reason || "A penalty has been assigned to multiple students.",
    type: "fine_added",
    audience: "all",
    sentBy: req.user._id,
  });

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "penalty_bulk_added",
    entity: "Penalty",
    details: { count: inserted.length, type: body.type },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, { count: inserted.length }, `${inserted.length} penalties assigned.`, 201);
});

export const updatePenalty = wrapAsync(async (req, res) => {
  const penalty = await Penalty.findById(req.params.id);
  if (!penalty) throw ApiError.notFound("Penalty not found.");
  const body = req.body;

  ["subject", "course", "reason", "remarks", "customPenalty"].forEach((f) => {
    if (body[f] !== undefined) penalty[f] = body[f];
  });
  if (body.quantity || body.type || body.customKind || body.amount) {
    const rules = await getActiveRules();
    const computed = computePenalty({
      type: body.type || penalty.type,
      quantity: body.quantity || penalty.quantity,
      customKind: body.customKind,
      customAmount: body.amount,
    }, rules);
    Object.assign(penalty, computed);
    if (body.type) penalty.type = body.type;
    if (body.quantity) penalty.quantity = body.quantity;
  }
  if (body.date) penalty.date = new Date(body.date);
  if (body.isActive !== undefined) penalty.isActive = body.isActive;

  await penalty.save();
  await recomputeStudent(penalty.student);

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "penalty_updated",
    entity: "Penalty",
    entityId: penalty._id,
    details: { student: penalty.student },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, { penalty }, "Penalty updated.");
});

export const deletePenalty = wrapAsync(async (req, res) => {
  const penalty = await Penalty.findById(req.params.id);
  if (!penalty) throw ApiError.notFound("Penalty not found.");
  const studentId = penalty.student;
  await penalty.deleteOne();
  await recomputeStudent(studentId);

  await Notice.create({
    title: "Penalty removed",
    body: "A penalty assigned to you has been removed.",
    type: "fine_removed",
    audience: "student",
    targetStudent: studentId,
    sentBy: req.user._id,
  });

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "penalty_deleted",
    entity: "Penalty",
    entityId: req.params.id,
    details: {},
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, {}, "Penalty deleted.");
});

function humanType(type, label) {
  switch (type) {
    case "class_miss": return "Class Miss (Chocolate)";
    case "class_test_miss": return "Class Test Miss (Kacchi)";
    case "a_plus": return "A+ (Duck)";
    case "lab_miss": return "Lab Miss";
    case "presentation_fee": return "Presentation Fee";
    case "custom": return label || "Custom Penalty";
    default: return type;
  }
}

// ============ Custom Penalty Templates ============
export const listCustomPenalties = wrapAsync(async (req, res) => {
  const items = await CustomPenalty.find({ isActive: true }).sort({ createdAt: -1 }).lean();
  return sendSuccess(res, { items }, "Custom penalties fetched.");
});

export const createCustomPenalty = wrapAsync(async (req, res) => {
  const body = req.body;
  const exists = await CustomPenalty.findOne({ name: body.name });
  if (exists) throw ApiError.conflict("Custom penalty with this name already exists.");
  const cp = await CustomPenalty.create({
    name: body.name,
    description: body.description || "",
    kind: body.kind || "money",
    defaultAmount: body.defaultAmount || 0,
    defaultQuantity: body.defaultQuantity || 1,
    createdBy: req.user._id,
  });
  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "custom_penalty_created",
    entity: "CustomPenalty",
    entityId: cp._id,
    details: { name: cp.name },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });
  return sendSuccess(res, { customPenalty: cp }, "Custom penalty created.", 201);
});

export const deleteCustomPenalty = wrapAsync(async (req, res) => {
  await CustomPenalty.findByIdAndDelete(req.params.id);
  return sendSuccess(res, {}, "Custom penalty deleted.");
});

export default {
  listPenalties, getPenalty, createPenalty, bulkCreatePenalties, updatePenalty, deletePenalty,
  listCustomPenalties, createCustomPenalty, deleteCustomPenalty,
};
