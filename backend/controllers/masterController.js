import Master from "../models/Master.js";
import ApiError from "../utils/ApiError.js";
import { sendSuccess, getClientIp } from "../utils/response.js";
import { wrapAsync } from "../middlewares/error.js";
import logActivity from "../middlewares/audit.js";

export const MASTER_TYPES = ["department", "semester", "batch", "subject"];

// Any teacher: read active options for dropdowns
export const listMasters = wrapAsync(async (req, res) => {
  const filter = {};
  if (req.query.type) {
    if (!MASTER_TYPES.includes(req.query.type)) throw ApiError.badRequest("Invalid master type.");
    filter.type = req.query.type;
  }
  if (req.query.department) filter.department = req.query.department;
  // Teachers see active only; admin can request all with ?all=true
  if (!(req.user?.role === "admin" && req.query.all === "true")) {
    filter.isActive = true;
  }
  const masters = await Master.find(filter).sort({ type: 1, sortOrder: 1, value: 1 }).lean();
  return sendSuccess(res, { masters }, "Masters fetched.");
});

// Admin: create / update / delete options
export const createMaster = wrapAsync(async (req, res) => {
  const { type, value, code, department, sortOrder } = req.body;
  if (!type || !value) throw ApiError.badRequest("type and value are required.");
  if (!MASTER_TYPES.includes(type)) throw ApiError.badRequest("Invalid master type.");

  const exists = await Master.findOne({ type, value: String(value).trim() });
  if (exists) throw ApiError.conflict("This option already exists.");

  // New options always go to the bottom of the list (append order)
  let order = Number(sortOrder);
  if (!sortOrder) {
    const last = await Master.findOne({ type }).sort({ sortOrder: -1 }).lean();
    order = (last?.sortOrder || 0) + 1;
  }

  const master = await Master.create({
    type,
    value: String(value).trim(),
    code: (code || "").trim(),
    department: (department || "").trim(),
    sortOrder: order,
  });

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "master_created",
    entity: "Master",
    entityId: master._id,
    details: { type, value: master.value },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, { master }, "Option added.", 201);
});

export const updateMaster = wrapAsync(async (req, res) => {
  const master = await Master.findById(req.params.id);
  if (!master) throw ApiError.notFound("Option not found.");
  const { value, code, department, isActive, sortOrder } = req.body;

  if (value !== undefined && String(value).trim() !== master.value) {
    const clash = await Master.findOne({ type: master.type, value: String(value).trim() });
    if (clash) throw ApiError.conflict("Another option with this value already exists.");
    master.value = String(value).trim();
  }
  if (code !== undefined) master.code = String(code).trim();
  if (department !== undefined) master.department = String(department).trim();
  if (isActive !== undefined) master.isActive = !!isActive;
  if (sortOrder !== undefined) master.sortOrder = Number(sortOrder) || 0;
  await master.save();

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "master_updated",
    entity: "Master",
    entityId: master._id,
    details: { type: master.type, value: master.value },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, { master }, "Option updated.");
});

export const deleteMaster = wrapAsync(async (req, res) => {
  const master = await Master.findById(req.params.id);
  if (!master) throw ApiError.notFound("Option not found.");
  await master.deleteOne();

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "master_deleted",
    entity: "Master",
    entityId: req.params.id,
    details: { type: master.type, value: master.value },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, {}, "Option deleted.");
});

export default { listMasters, createMaster, updateMaster, deleteMaster, MASTER_TYPES };
