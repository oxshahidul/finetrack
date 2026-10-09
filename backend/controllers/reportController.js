import Penalty from "../models/Penalty.js";
import Payment from "../models/Payment.js";
import Student from "../models/Student.js";
import Settings from "../models/Settings.js";
import { sendSuccess, getClientIp } from "../utils/response.js";
import { wrapAsync } from "../middlewares/error.js";
import logActivity from "../middlewares/audit.js";
import { exportReportExcel, exportReportCsv } from "../services/excelService.js";
import { generateReportPdf } from "../services/pdfService.js";

const buildRange = (range, req) => {
  const today = new Date();
  let from, to = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);
  switch (range) {
    case "daily":
      from = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      break;
    case "weekly": {
      const day = today.getDay();
      from = new Date(today.getFullYear(), today.getMonth(), today.getDate() - day);
      break;
    }
    case "monthly":
      from = new Date(today.getFullYear(), today.getMonth(), 1);
      break;
    case "semester":
      from = new Date(today.getFullYear(), today.getMonth() - (today.getMonth() % 6), 1);
      break;
    case "custom":
      from = new Date((req?.body?.fromDate || req?.query?.fromDate));
      to = new Date((req?.body?.toDate || req?.query?.toDate));
      break;
    default:
      from = new Date(today.getFullYear(), today.getMonth(), 1);
  }
  return { from, to };
};

export const generateReport = wrapAsync(async (req, res) => {
  const range = req.query.range || "monthly";
  const { from, to } = buildRange(range, req);

  const match = {};
  if (req.query.fromDate && req.query.toDate) {
    match.paymentDate = { $gte: new Date(req.query.fromDate), $lte: new Date(req.query.toDate) };
  } else {
    match.paymentDate = { $gte: from, $lte: to };
  }
  if (req.query.department) {
    // need to join student — easier with aggregate
  }

  let payments = await Payment.find(match)
    .populate("student", "name studentId department semester batch email phone")
    .populate("receivedBy", "name")
    .lean();

  let penalties = await Penalty.find({ date: { $gte: from, $lte: to } })
    .populate("student", "name studentId department semester batch")
    .populate("assignedBy", "name")
    .lean();

  if (req.query.department) {
    payments = payments.filter((p) => p.student?.department === req.query.department);
    penalties = penalties.filter((p) => p.student?.department === req.query.department);
  }
  if (req.query.semester) {
    const s = Number(req.query.semester);
    payments = payments.filter((p) => p.student?.semester === s);
    penalties = penalties.filter((p) => p.student?.semester === s);
  }
  if (req.query.batch) {
    payments = payments.filter((p) => p.student?.batch === req.query.batch);
    penalties = penalties.filter((p) => p.student?.batch === req.query.batch);
  }
  if (req.query.studentId) {
    payments = payments.filter((p) => p.student?._id.toString() === req.query.studentId);
    penalties = penalties.filter((p) => p.student?._id.toString() === req.query.studentId);
  }

  const totalCollected = payments.reduce((s, p) => s + p.amount, 0);
  const totalPenaltyAmount = penalties.reduce((s, p) => s + p.amount, 0);

  return sendSuccess(res, {
    range,
    from,
    to,
    summary: {
      totalCollected,
      totalPenaltyAmount,
      paymentsCount: payments.length,
      penaltiesCount: penalties.length,
    },
    payments,
    penalties,
  }, "Report generated.");
});

export const exportReport = wrapAsync(async (req, res) => {
  const format = (req.query.format || "excel").toLowerCase();
  const range = req.query.range || "monthly";
  const { from, to } = buildRange(range, req);

  let payments = await Payment.find({ paymentDate: { $gte: from, $lte: to } })
    .populate("student", "name studentId department semester batch email phone")
    .populate("receivedBy", "name")
    .lean();

  let penalties = await Penalty.find({ date: { $gte: from, $lte: to } })
    .populate("student", "name studentId department semester batch")
    .populate("assignedBy", "name")
    .lean();

  if (req.query.department) {
    payments = payments.filter((p) => p.student?.department === req.query.department);
    penalties = penalties.filter((p) => p.student?.department === req.query.department);
  }
  if (req.query.semester) {
    const s = Number(req.query.semester);
    payments = payments.filter((p) => p.student?.semester === s);
    penalties = penalties.filter((p) => p.student?.semester === s);
  }
  if (req.query.batch) {
    payments = payments.filter((p) => p.student?.batch === req.query.batch);
    penalties = penalties.filter((p) => p.student?.batch === req.query.batch);
  }
  if (req.query.studentId) {
    payments = payments.filter((p) => p.student?._id.toString() === req.query.studentId);
    penalties = penalties.filter((p) => p.student?._id.toString() === req.query.studentId);
  }

  const settings = (await Settings.findOne()) || {};
  const data = { range, from, to, payments, penalties, settings };

  logActivity({
    actor: req.user._id,
    actorModel: "Teacher",
    actorName: req.user.name,
    action: "report_exported",
    entity: "Report",
    details: { format, range, count: payments.length + penalties.length },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  if (format === "excel") {
    const buffer = await exportReportExcel(data);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="report-${range}.xlsx"`);
    return res.end(buffer);
  }
  if (format === "csv") {
    const csv = exportReportCsv(data);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="report-${range}.csv"`);
    return res.send(csv);
  }
  if (format === "pdf") {
    const buffer = await generateReportPdf(data);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="report-${range}.pdf"`);
    return res.end(buffer);
  }
  throw new Error("Unsupported format");
});

export default { generateReport, exportReport };
