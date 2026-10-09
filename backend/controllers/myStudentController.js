import Penalty from "../models/Penalty.js";
import Payment from "../models/Payment.js";
import Notice from "../models/Notice.js";
import Settings from "../models/Settings.js";
import ApiError from "../utils/ApiError.js";
import { sendSuccess, sendPaginated } from "../utils/response.js";
import { wrapAsync } from "../middlewares/error.js";
import { generateReceiptPdf } from "../services/pdfService.js";

export const myPenalties = wrapAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const filter = { student: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.type) filter.type = req.query.type;
  const [items, total] = await Promise.all([
    Penalty.find(filter).populate("assignedBy", "name").sort({ date: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Penalty.countDocuments(filter),
  ]);
  return sendPaginated(res, { items, total, page, limit, message: "Your penalties." });
});

export const myPayments = wrapAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const filter = { student: req.user._id };
  const [items, total] = await Promise.all([
    Payment.find(filter).populate("receivedBy", "name").sort({ paymentDate: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Payment.countDocuments(filter),
  ]);
  return sendPaginated(res, { items, total, page, limit, message: "Your payments." });
});

export const myNotices = wrapAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const filter = {
    $or: [
      { audience: "all" },
      { audience: "student", targetStudent: req.user._id },
      { audience: "department", targetDepartment: req.user.department },
      { audience: "semester", targetSemester: req.user.semester },
      { audience: "batch", targetBatch: req.user.batch },
    ],
  };
  const [items, total] = await Promise.all([
    Notice.find(filter).populate("sentBy", "name").sort({ isPinned: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Notice.countDocuments(filter),
  ]);
  return sendPaginated(res, { items, total, page, limit, message: "Your notices." });
});

export const myReceipt = wrapAsync(async (req, res) => {
  const payment = await Payment.findOne({ _id: req.params.id, student: req.user._id })
    .populate("student", "name studentId department semester batch photo email phone")
    .populate("receivedBy", "name designation department");
  if (!payment) throw ApiError.notFound("Payment not found.");
  const settings = (await Settings.findOne()) || {};
  const pdf = await generateReceiptPdf(payment, settings);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="receipt-${payment.receiptNo}.pdf"`);
  return res.end(pdf);
});

export default { myPenalties, myPayments, myNotices, myReceipt };
