import Student from "../models/Student.js";
import ApiError from "../utils/ApiError.js";
import { sendSuccess, sendPaginated, getClientIp } from "../utils/response.js";
import { wrapAsync } from "../middlewares/error.js";
import logActivity from "../middlewares/audit.js";
import { recomputeStudent } from "../services/recompute.js";
import { exportStudentsExcel, importStudentsExcel, studentTemplateExcel } from "../services/excelService.js";
import { upload } from "../middlewares/upload.js";

const parseFilters = (q) => {
  const filter = {};
  if (q.search) {
    const rx = new RegExp(q.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { studentId: rx }, { email: rx }, { phone: rx }];
  }
  if (q.department) {
    const escaped = q.department.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.department = new RegExp(`^${escaped}$`, "i");
  }
  if (q.semester) filter.semester = Number(q.semester);
  if (q.batch) filter.batch = q.batch;
  if (q.status) filter.status = q.status;
  return filter;
};

export const listStudents = wrapAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const sortField = req.query.sortBy || "createdAt";
  const sortOrder = req.query.sortOrder === "asc" ? 1 : -1;
  const filter = parseFilters(req.query);

  const [items, total] = await Promise.all([
    Student.find(filter)
      .sort({ [sortField]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Student.countDocuments(filter),
  ]);

  return sendPaginated(res, { items, total, page, limit, message: "Students fetched." });
});

export const getStudent = wrapAsync(async (req, res) => {
  const student = await Student.findById(req.params.id).lean();
  if (!student) throw ApiError.notFound("Student not found.");
  return sendSuccess(res, { student }, "Student fetched.");
});

export const createStudent = wrapAsync(async (req, res) => {
  const body = req.body;
  const studentId = body.studentId?.toUpperCase();
  // Email is auto-generated when not provided (students log in with ID anyway)
  const email = body.email?.toLowerCase() || (studentId ? `${studentId.toLowerCase()}@student.finetrack.edu` : undefined);
  if (!body.name || !studentId || !body.department) {
    throw ApiError.badRequest("Name, Student ID and Department are required.");
  }
  const exists = await Student.findOne({
    $or: [{ email }, { studentId }],
  });
  if (exists) throw ApiError.conflict("Student with this email or ID already exists.");

  const student = await Student.create({
    name: body.name,
    studentId,
    email,
    password: body.password || "Bu@1234",
    phone: body.phone || "",
    photo: body.photo || "",
    department: body.department,
    semester: Number(body.semester) || 1,
    batch: body.batch,
    rollNumber: body.rollNumber || "",
    status: body.status || "active",
  });

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "student_added",
    entity: "Student",
    entityId: student._id,
    details: { name: student.name, studentId: student.studentId },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, { student: student.toJSON() }, "Student created.", 201);
});

export const updateStudent = wrapAsync(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw ApiError.notFound("Student not found.");

  const body = req.body;
  const updatable = ["name", "phone", "photo", "department", "semester", "batch", "rollNumber", "status"];
  updatable.forEach((f) => {
    if (body[f] !== undefined) student[f] = body[f];
  });
  if (body.password) {
    student.password = body.password;
  }

  await student.save();
  await recomputeStudent(student._id);

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "student_updated",
    entity: "Student",
    entityId: student._id,
    details: { name: student.name },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, { student: student.toJSON() }, "Student updated.");
});

export const deleteStudent = wrapAsync(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw ApiError.notFound("Student not found.");

  await student.deleteOne();

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "student_deleted",
    entity: "Student",
    entityId: req.params.id,
    details: { name: student.name, studentId: student.studentId },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, {}, "Student deleted.");
});

export const bulkDeleteStudents = wrapAsync(async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) throw ApiError.badRequest("ids array required.");
  const result = await Student.deleteMany({ _id: { $in: ids } });
  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "students_bulk_deleted",
    entity: "Student",
    details: { count: result.deletedCount },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });
  return sendSuccess(res, { deletedCount: result.deletedCount }, "Students deleted.");
});

export const exportStudents = wrapAsync(async (req, res) => {
  const filter = parseFilters(req.query);
  const students = await Student.find(filter).lean();
  const buffer = await exportStudentsExcel(students);
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="students.xlsx"');
  return res.end(buffer);
});

export const downloadTemplate = wrapAsync(async (_req, res) => {
  const buffer = await studentTemplateExcel();
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="student-import-template.xlsx"');
  return res.end(buffer);
});

export const importStudents = [
  upload.single("file"),
  wrapAsync(async (req, res) => {
    if (!req.file) throw ApiError.badRequest("Excel file is required.");
    const result = await importStudentsExcel(req.file.path, req.user);
    logActivity({
      actor: req.user._id,
      actorModel: "Teacher",
      actorName: req.user.name,
      action: "students_imported",
      entity: "Student",
      details: { created: result.created, skipped: result.skipped },
      ipAddress: getClientIp(req),
      userAgent: req.headers["user-agent"] || "",
    });
    return sendSuccess(res, result, `Imported ${result.created} students.`);
  }),
];

export const getStudentStats = wrapAsync(async (req, res) => {
  const total = await Student.countDocuments({});
  const active = await Student.countDocuments({ status: "active" });
  const byDepartment = await Student.aggregate([
    { $group: { _id: "$department", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  const bySemester = await Student.aggregate([
    { $group: { _id: "$semester", count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
  const byBatch = await Student.aggregate([
    { $group: { _id: "$batch", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  return sendSuccess(res, { total, active, byDepartment, bySemester, byBatch }, "Student stats.");
});

export default {
  listStudents, getStudent, createStudent, updateStudent, deleteStudent,
  bulkDeleteStudents, exportStudents, importStudents, getStudentStats, downloadTemplate,
};
