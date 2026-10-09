import Payment from "../models/Payment.js";
import Penalty from "../models/Penalty.js";
import Student from "../models/Student.js";
import ApiError from "../utils/ApiError.js";
import { sendSuccess, sendPaginated, getClientIp } from "../utils/response.js";
import { wrapAsync } from "../middlewares/error.js";
import logActivity from "../middlewares/audit.js";
import { recomputeStudent } from "../services/recompute.js";
import { generateReceiptNo } from "../utils/jwt.js";
import { generateReceiptPdf } from "../services/pdfService.js";
import Notice from "../models/Notice.js";

export const listPayments = wrapAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const sortField = req.query.sortBy || "paymentDate";
  const sortOrder = req.query.sortOrder === "asc" ? 1 : -1;
  const filter = {};
  if (req.query.studentId) filter.student = req.query.studentId;
  if (req.query.method) filter.method = req.query.method;
  if (req.query.fromDate || req.query.toDate) {
    filter.paymentDate = {};
    if (req.query.fromDate) filter.paymentDate.$gte = new Date(req.query.fromDate);
    if (req.query.toDate) filter.paymentDate.$lte = new Date(req.query.toDate);
  }

  const [items, total] = await Promise.all([
    Payment.find(filter)
      .populate("student", "name studentId department semester batch photo")
      .populate("receivedBy", "name")
      .sort({ [sortField]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Payment.countDocuments(filter),
  ]);

  return sendPaginated(res, { items, total, page, limit, message: "Payments fetched." });
});

export const createPayment = wrapAsync(async (req, res) => {
  const body = req.body;
  const student = await Student.findById(body.studentId);
  if (!student) throw ApiError.notFound("Student not found.");
  if (!body.amount || body.amount <= 0) throw ApiError.badRequest("Payment amount must be positive.");

  const payment = await Payment.create({
    student: student._id,
    penalty: body.penaltyId || null,
    receivedBy: req.user._id,
    teacherName: req.user.name,
    amount: Number(body.amount),
    paymentType: body.paymentType || "full",
    method: body.method || "cash",
    transactionId: body.transactionId || "",
    paymentDate: body.paymentDate ? new Date(body.paymentDate) : new Date(),
    receiptNo: generateReceiptNo(),
    note: body.note || "",
  });

  await recomputeStudent(student._id);

  await Notice.create({
    title: "Payment recorded",
    body: `A payment of ৳${payment.amount} has been recorded via ${payment.method}.`,
    type: "payment_updated",
    audience: "student",
    targetStudent: student._id,
    sentBy: req.user._id,
  });

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "payment_added",
    entity: "Payment",
    entityId: payment._id,
    details: { student: student.name, amount: payment.amount, method: payment.method },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, { payment }, "Payment recorded.", 201);
});

export const bulkCreatePayments = wrapAsync(async (req, res) => {
  const { payments } = req.body;
  if (!Array.isArray(payments) || payments.length === 0) {
    throw ApiError.badRequest("payments array required.");
  }
  const created = [];
  for (const p of payments) {
    const student = await Student.findById(p.studentId);
    if (!student) continue;
    const payment = await Payment.create({
      student: student._id,
      penalty: p.penaltyId || null,
      receivedBy: req.user._id,
      teacherName: req.user.name,
      amount: Number(p.amount),
      paymentType: p.paymentType || "full",
      method: p.method || "cash",
      transactionId: p.transactionId || "",
      paymentDate: p.paymentDate ? new Date(p.paymentDate) : new Date(),
      receiptNo: generateReceiptNo(),
      note: p.note || "",
    });
    created.push(payment);
    await recomputeStudent(student._id);
  }
  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "payment_bulk_added",
    entity: "Payment",
    details: { count: created.length },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });
  return sendSuccess(res, { count: created.length }, `${created.length} payments recorded.`, 201);
});

export const deletePayment = wrapAsync(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw ApiError.notFound("Payment not found.");
  const studentId = payment.student;
  await payment.deleteOne();
  await recomputeStudent(studentId);

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "payment_deleted",
    entity: "Payment",
    entityId: req.params.id,
    details: {},
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, {}, "Payment deleted.");
});

export const downloadReceipt = wrapAsync(async (req, res) => {
  const payment = await Payment.findById(req.params.id)
    .populate("student", "name studentId department semester batch photo email phone")
    .populate("receivedBy", "name designation department");
  if (!payment) throw ApiError.notFound("Payment not found.");

  const Settings = (await import("../models/Settings.js")).default;
  const settings = (await Settings.findOne()) || {};

  const pdfBuffer = await generateReceiptPdf(payment, settings);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="receipt-${payment.receiptNo}.pdf"`);
  return res.end(pdfBuffer);
});

export default { listPayments, createPayment, bulkCreatePayments, deletePayment, downloadReceipt };
