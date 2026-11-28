import Teacher from "../models/Teacher.js";
import ApiError from "../utils/ApiError.js";
import { sendSuccess, sendPaginated, getClientIp } from "../utils/response.js";
import { wrapAsync } from "../middlewares/error.js";
import logActivity from "../middlewares/audit.js";

// Admin-only: manage teacher/admin accounts (system access)

export const listTeachers = wrapAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const filter = {};
  if (req.query.search) {
    const rx = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { email: rx }, { department: rx }];
  }
  if (req.query.role) filter.role = req.query.role;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === "true";

  const [items, total] = await Promise.all([
    Teacher.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Teacher.countDocuments(filter),
  ]);
  return sendPaginated(res, { items, total, page, limit, message: "Teachers fetched." });
});

export const createTeacher = wrapAsync(async (req, res) => {
  const { name, email, password, phone, department, designation, role, isActive } = req.body;
  if (!name || !email) throw ApiError.badRequest("Name and email are required.");

  const cleanEmail = String(email).toLowerCase().trim();
  const exists = await Teacher.findOne({ email: cleanEmail });
  if (exists) throw ApiError.conflict("An account with this email already exists.");

  const teacher = await Teacher.create({
    name: String(name).trim(),
    email: cleanEmail,
    password: password || "Teacher@123",
    phone: phone || "",
    department: department || "Administration",
    designation: designation || "Teacher",
    role: role === "admin" ? "admin" : "teacher",
    isActive: isActive !== undefined ? !!isActive : true,
  });

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "teacher_added",
    entity: "Teacher",
    entityId: teacher._id,
    details: { name: teacher.name, email: teacher.email, role: teacher.role },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, { teacher: teacher.toJSON() }, "Account created.", 201);
});

export const updateTeacher = wrapAsync(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id).select("+password");
  if (!teacher) throw ApiError.notFound("Account not found.");

  const isSelf = String(teacher._id) === String(req.user._id);
  const { name, phone, department, designation, role, isActive, password } = req.body;

  // Safety: cannot remove your own admin access or deactivate yourself
  if (isSelf) {
    if (role && role !== "admin") throw ApiError.badRequest("You cannot remove your own admin access.");
    if (isActive === false) throw ApiError.badRequest("You cannot deactivate your own account.");
  }

  if (name !== undefined) teacher.name = String(name).trim();
  if (phone !== undefined) teacher.phone = phone;
  if (department !== undefined) teacher.department = department;
  if (designation !== undefined) teacher.designation = designation;
  if (role !== undefined) teacher.role = role === "admin" ? "admin" : "teacher";
  if (isActive !== undefined) teacher.isActive = !!isActive;
  if (password) teacher.password = password;

  await teacher.save();

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "teacher_updated",
    entity: "Teacher",
    entityId: teacher._id,
    details: { name: teacher.name },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, { teacher: teacher.toJSON() }, "Account updated.");
});

export const deleteTeacher = wrapAsync(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) throw ApiError.notFound("Account not found.");
  if (String(teacher._id) === String(req.user._id)) {
    throw ApiError.badRequest("You cannot delete your own account.");
  }
  await teacher.deleteOne();

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "teacher_deleted",
    entity: "Teacher",
    entityId: req.params.id,
    details: { name: teacher.name, email: teacher.email },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, {}, "Account deleted.");
});

export default { listTeachers, createTeacher, updateTeacher, deleteTeacher };
