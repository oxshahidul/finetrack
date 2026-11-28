import Attendance from "../models/Attendance.js";
import Penalty from "../models/Penalty.js";
import Student from "../models/Student.js";
import Notice from "../models/Notice.js";
import ApiError from "../utils/ApiError.js";
import { sendSuccess, sendPaginated, getClientIp } from "../utils/response.js";
import { wrapAsync } from "../middlewares/error.js";
import logActivity from "../middlewares/audit.js";
import { computePenalty, getActiveRules } from "../utils/penaltyEngine.js";
import { recomputeStudent } from "../services/recompute.js";

export const ATTENDANCE_TYPES = ["class", "class_test", "lab", "presentation"];

// Absent mark -> which penalty type + reason per sheet type
const ABSENT_PENALTY = {
  class: { type: "class_miss", reason: "Absent in class (attendance)" },
  class_test: { type: "class_test_miss", reason: "Absent in class test (attendance)" },
  lab: { type: "lab_miss", reason: "Absent in lab (attendance)" },
  presentation: { type: "presentation_fee", reason: "Missed compulsory presentation (attendance)" },
};

const TYPE_LABEL = {
  class: "Regular Class",
  class_test: "Class Test",
  lab: "Lab",
  presentation: "Presentation",
};

function dayRange(dateStr) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) throw ApiError.badRequest("Invalid date.");
  const start = new Date(d);
  start.setHours(0, 0, 0, 0);
  const end = new Date(d);
  end.setHours(23, 59, 59, 999);
  return { day: start, start, end };
}

async function buildMarks(marks) {
  if (!Array.isArray(marks) || marks.length === 0) {
    throw ApiError.badRequest("marks array with at least one student is required.");
  }
  const ids = [...new Set(marks.map((m) => String(m.student)))];
  const students = await Student.find({ _id: { $in: ids } }).lean();
  if (students.length === 0) throw ApiError.badRequest("No valid students found.");
  const byId = new Map(students.map((s) => [String(s._id), s]));
  return marks
    .filter((m) => byId.has(String(m.student)))
    .map((m) => {
      const s = byId.get(String(m.student));
      return {
        student: s._id,
        studentName: s.name,
        studentIdNo: s.studentId,
        status: m.status === "A" ? "A" : "P",
        aPlus: m.aPlus === true,
        createdAt: s.createdAt,
      };
    })
    // First-to-last: student add/import order (fixes reversed sheets)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .map(({ createdAt, ...rest }) => rest);
}

function sheetScope(sheet) {
  return [TYPE_LABEL[sheet.type] || sheet.type, sheet.subject, sheet.course, sheet.batch]
    .filter(Boolean)
    .join(" · ");
}

// Generate penalty docs from confirmed marks (no DB writes yet)
async function penaltiesForMarks(sheet, teacher, rules) {
  const docs = [];
  const notices = [];
  for (const mark of sheet.marks) {
    const student = await Student.findById(mark.student);
    if (!student) continue;
    const scope = sheetScope(sheet);

    if (mark.status === "A") {
      const mapping = ABSENT_PENALTY[sheet.type];
      const computed = computePenalty({ type: mapping.type, quantity: 1 }, rules);
      docs.push({
        student: student._id,
        assignedBy: teacher._id,
        teacherName: teacher.name,
        type: mapping.type,
        subject: sheet.subject || "",
        course: sheet.course || "",
        semester: student.semester,
        batch: student.batch,
        department: student.department,
        reason: `${mapping.reason}${scope ? ` — ${scope}` : ""}`,
        remarks: `Attendance sheet ${sheet._id}`,
        date: sheet.date,
        quantity: 1,
        ...computed,
        dueAmount: computed.amount,
        _mark: "absent",
      });
      notices.push({ student: student._id, kind: "absent" });
    }

    if (mark.aPlus) {
      const computed = computePenalty({ type: "a_plus", quantity: 1 }, rules);
      docs.push({
        student: student._id,
        assignedBy: teacher._id,
        teacherName: teacher.name,
        type: "a_plus",
        subject: sheet.subject || "",
        course: sheet.course || "",
        semester: student.semester,
        batch: student.batch,
        department: student.department,
        reason: `A+ achievement${scope ? ` — ${scope}` : ""}`,
        remarks: `Attendance sheet ${sheet._id}`,
        date: sheet.date,
        quantity: 1,
        ...computed,
        dueAmount: computed.amount,
        _mark: "aplus",
      });
      notices.push({ student: student._id, kind: "aplus" });
    }
  }
  return { docs, notices };
}

export const listSheets = wrapAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const filter = {};
  if (req.query.type) filter.type = req.query.type;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.department) filter.department = req.query.department;
  if (req.query.batch) filter.batch = req.query.batch;
  if (req.query.fromDate || req.query.toDate) {
    filter.date = {};
    if (req.query.fromDate) filter.date.$gte = new Date(req.query.fromDate);
    if (req.query.toDate) filter.date.$lte = new Date(req.query.toDate);
  }
  const [items, total] = await Promise.all([
    Attendance.find(filter)
      .populate("createdBy", "name")
      .sort({ date: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Attendance.countDocuments(filter),
  ]);
  // Attach counts without storing them
  const withCounts = items.map((s) => ({
    ...s,
    presentCount: s.marks.filter((m) => m.status === "P").length,
    absentCount: s.marks.filter((m) => m.status === "A").length,
    aPlusCount: s.marks.filter((m) => m.aPlus).length,
    marks: undefined,
  }));
  return sendPaginated(res, { items: withCounts, total, page, limit, message: "Attendance sheets fetched." });
});

export const getSheet = wrapAsync(async (req, res) => {
  const sheet = await Attendance.findById(req.params.id)
    .populate("createdBy", "name")
    .populate("marks.student", "name studentId photo department semester batch createdAt");
  if (!sheet) throw ApiError.notFound("Attendance sheet not found.");
  // Display students first-to-last (add/import order) even for sheets saved reversed
  if (Array.isArray(sheet.marks)) {
    sheet.marks.sort((a, b) => {
      const ta = a.student?.createdAt ? new Date(a.student.createdAt).getTime() : 0;
      const tb = b.student?.createdAt ? new Date(b.student.createdAt).getTime() : 0;
      return ta - tb;
    });
  }
  return sendSuccess(res, { sheet }, "Attendance sheet fetched.");
});

export const createSheet = wrapAsync(async (req, res) => {
  const { date, type, department, semester, batch, subject, course, remarks, marks } = req.body;
  if (!date || !type) throw ApiError.badRequest("date and type are required.");
  if (!ATTENDANCE_TYPES.includes(type)) throw ApiError.badRequest("Invalid attendance type.");

  const { day, start, end } = dayRange(date);

  // Idempotency: one sheet per day/type/scope
  const existing = await Attendance.findOne({
    date: { $gte: start, $lte: end },
    type,
    subject: subject || "",
    course: course || "",
    department: department || "",
    batch: batch || "",
  }).lean();
  if (existing) {
    throw ApiError.conflict(`A sheet for this date, type and class already exists (id: ${existing._id}). Open it to edit or confirm.`);
  }

  const builtMarks = await buildMarks(marks);

  const sheet = await Attendance.create({
    date: day,
    type,
    department: department || "",
    semester: semester !== undefined && semester !== "" ? Number(semester) : undefined,
    batch: batch || "",
    subject: subject || "",
    course: course || "",
    remarks: remarks || "",
    status: "draft",
    createdBy: req.user._id,
    teacherName: req.user.name,
    marks: builtMarks,
  });

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "attendance_draft_saved",
    entity: "Attendance",
    entityId: sheet._id,
    details: { type, students: builtMarks.length },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, { sheet }, "Attendance draft saved.", 201);
});

export const updateSheet = wrapAsync(async (req, res) => {
  const sheet = await Attendance.findById(req.params.id);
  if (!sheet) throw ApiError.notFound("Attendance sheet not found.");
  if (sheet.status === "confirmed") {
    throw ApiError.badRequest("Confirmed sheets cannot be edited. Void the sheet and create a new one.");
  }
  const { date, type, department, semester, batch, subject, course, remarks, marks } = req.body;
  if (type && !ATTENDANCE_TYPES.includes(type)) throw ApiError.badRequest("Invalid attendance type.");
  if (date) sheet.date = dayRange(date).day;
  if (type) sheet.type = type;
  if (department !== undefined) sheet.department = department;
  if (semester !== undefined) sheet.semester = semester === "" ? undefined : Number(semester);
  if (batch !== undefined) sheet.batch = batch;
  if (subject !== undefined) sheet.subject = subject;
  if (course !== undefined) sheet.course = course;
  if (remarks !== undefined) sheet.remarks = remarks;
  if (marks !== undefined) sheet.marks = await buildMarks(marks);
  await sheet.save();

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "attendance_draft_updated",
    entity: "Attendance",
    entityId: sheet._id,
    details: {},
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, { sheet }, "Attendance draft updated.");
});

export const confirmSheet = wrapAsync(async (req, res) => {
  const sheet = await Attendance.findById(req.params.id);
  if (!sheet) throw ApiError.notFound("Attendance sheet not found.");
  if (sheet.status === "confirmed") throw ApiError.badRequest("Sheet is already confirmed.");

  const rules = await getActiveRules();
  const { docs, notices } = await penaltiesForMarks(sheet, req.user, rules);

  let inserted = [];
  if (docs.length > 0) {
    const clean = docs.map(({ _mark, ...d }) => d);
    inserted = await Penalty.insertMany(clean);
    const affected = [...new Set(docs.map((d) => String(d.student)))];
    for (const id of affected) await recomputeStudent(id);
    // Notify affected students
    const noticeDocs = notices.map((n) => ({
      title: n.kind === "absent" ? "Absence marked in attendance" : "A+ recorded",
      body:
        n.kind === "absent"
          ? `You were marked absent (${TYPE_LABEL[sheet.type]}). A penalty has been applied.`
          : "An A+ has been recorded for you. Ducks awarded!",
      type: n.kind === "absent" ? "fine_added" : "announcement",
      audience: "student",
      targetStudent: n.student,
      sentBy: req.user._id,
    }));
    if (noticeDocs.length > 0) await Notice.insertMany(noticeDocs);
  }

  sheet.status = "confirmed";
  sheet.penalties = inserted.map((p) => p._id);
  sheet.confirmedAt = new Date();
  await sheet.save();

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "attendance_confirmed",
    entity: "Attendance",
    entityId: sheet._id,
    details: { type: sheet.type, penalties: inserted.length },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(
    res,
    { sheet, count: inserted.length },
    inserted.length > 0 ? `${inserted.length} penalties generated from attendance.` : "Sheet confirmed. No penalties needed (all present, no A+)."
  );
});

export const deleteSheet = wrapAsync(async (req, res) => {
  const sheet = await Attendance.findById(req.params.id);
  if (!sheet) throw ApiError.notFound("Attendance sheet not found.");

  let reversed = 0;
  if (sheet.status === "confirmed" && sheet.penalties.length > 0) {
    const penalties = await Penalty.find({ _id: { $in: sheet.penalties } }).lean();
    const affected = [...new Set(penalties.map((p) => String(p.student)))];
    await Penalty.deleteMany({ _id: { $in: sheet.penalties } });
    for (const id of affected) await recomputeStudent(id);
    reversed = penalties.length;
  }
  await sheet.deleteOne();

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "attendance_deleted",
    entity: "Attendance",
    entityId: req.params.id,
    details: { reversedPenalties: reversed },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(
    res,
    { reversed },
    reversed > 0 ? `Sheet voided. ${reversed} penalties reversed.` : "Attendance sheet deleted."
  );
});

export default {
  listSheets, getSheet, createSheet, updateSheet, confirmSheet, deleteSheet, ATTENDANCE_TYPES,
};
