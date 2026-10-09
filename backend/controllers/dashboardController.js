import Student from "../models/Student.js";
import Penalty from "../models/Penalty.js";
import Payment from "../models/Payment.js";
import ActivityLog from "../models/ActivityLog.js";
import { sendSuccess } from "../utils/response.js";
import { wrapAsync } from "../middlewares/error.js";

const startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const endOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
const startOfMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1);
const endOfMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);

export const teacherDashboard = wrapAsync(async (req, res) => {
  const today = new Date();
  const so = startOfDay(today);
  const eo = endOfDay(today);
  const sm = startOfMonth(today);
  const em = endOfMonth(today);

  const [
    totalStudents,
    activeStudents,
    todaysPayments,
    pendingAgg,
    totalCollectedAgg,
    monthlyCollectionAgg,
    monthlyPendingAgg,
    recentActivities,
    monthlyCollectionChart,
    fineDistributionChart,
    studentWiseChart,
    penaltyTypePie,
    attendanceStats,
  ] = await Promise.all([
    Student.countDocuments({}),
    Student.countDocuments({ status: "active" }),
    Payment.find({ paymentDate: { $gte: so, $lte: eo } }).lean(),
    Student.aggregate([{ $group: { _id: null, total: { $sum: "$summary.totalDue" } } }]),
    Payment.aggregate([{ $group: { _id: null, total: { $sum: "$amount" } } }]),
    Payment.aggregate([
      { $match: { paymentDate: { $gte: sm, $lte: em } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Student.aggregate([
      { $match: { "summary.totalDue": { $gt: 0 } } },
      { $group: { _id: null, total: { $sum: "$summary.totalDue" } } },
    ]),
    ActivityLog.find({})
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    // monthly collection chart - last 6 months
    Payment.aggregate([
      {
        $match: {
          paymentDate: { $gte: new Date(today.getFullYear(), today.getMonth() - 5, 1) },
        },
      },
      {
        $group: {
          _id: { year: { $year: "$paymentDate" }, month: { $month: "$paymentDate" } },
          total: { $sum: "$amount" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]),
    // fine distribution by department
    Penalty.aggregate([
      { $group: { _id: "$department", total: { $sum: "$amount" } } },
      { $sort: { total: -1 } },
    ]),
    // student-wise top fines
    Student.aggregate([
      { $match: { "summary.totalDue": { $gt: 0 } } },
      { $project: { name: 1, studentId: 1, total: "$summary.totalDue" } },
      { $sort: { total: -1 } },
      { $limit: 5 },
    ]),
    // penalty type pie
    Penalty.aggregate([
      { $group: { _id: "$type", count: { $sum: 1 }, total: { $sum: "$amount" } } },
    ]),
    // attendance stats (class miss = absent proxy)
    Penalty.aggregate([
      { $match: { type: "class_miss" } },
      { $group: { _id: "$department", misses: { $sum: "$quantity" } } },
    ]),
  ]);

  const todaysFine = todaysPayments.reduce((s, p) => s + p.amount, 0);
  const pendingFine = pendingAgg[0]?.total || 0;
  const totalCollected = totalCollectedAgg[0]?.total || 0;
  const monthlyCollection = monthlyCollectionAgg[0]?.total || 0;
  const monthlyPending = monthlyPendingAgg[0]?.total || 0;

  return sendSuccess(res, {
    cards: {
      totalStudents,
      activeStudents,
      todaysFine,
      pendingFine,
      totalCollected,
      monthlyCollection,
      monthlyPending,
    },
    recentActivities,
    charts: {
      monthlyCollection: monthlyCollectionChart.map((m) => ({
        label: `${m._id.year}-${String(m._id.month).padStart(2, "0")}`,
        total: m.total,
      })),
      fineDistribution: fineDistributionChart.map((f) => ({ label: f._id, total: f.total })),
      studentWiseFine: studentWiseChart,
      penaltyTypePie: penaltyTypePie.map((p) => ({ label: p._id, count: p.count, total: p.total })),
      attendanceStats: attendanceStats.map((a) => ({ label: a._id, misses: a.misses })),
    },
  }, "Dashboard data.");
});

export const studentDashboard = wrapAsync(async (req, res) => {
  const studentId = req.user._id;
  const student = await Student.findById(studentId).lean();
  const penalties = await Penalty.find({ student: studentId, isActive: true })
    .sort({ date: -1 })
    .limit(10)
    .populate("assignedBy", "name")
    .lean();
  const payments = await Payment.find({ student: studentId })
    .sort({ paymentDate: -1 })
    .limit(10)
    .populate("receivedBy", "name")
    .lean();
  const Notice = (await import("../models/Notice.js")).default;
  const notices = await Notice.find({
    $or: [
      { audience: "all" },
      { audience: "student", targetStudent: studentId },
      { audience: "department", targetDepartment: student.department },
      { audience: "semester", targetSemester: student.semester },
      { audience: "batch", targetBatch: student.batch },
    ],
  })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  return sendSuccess(res, {
    student,
    penalties,
    payments,
    notices,
    summary: student.summary,
  }, "Student dashboard.");
});

export default { teacherDashboard, studentDashboard };
