import Student from "../models/Student.js";
import Penalty from "../models/Penalty.js";
import Payment from "../models/Payment.js";
import { sendSuccess } from "../utils/response.js";
import { wrapAsync } from "../middlewares/error.js";

export const leaderboard = wrapAsync(async (req, res) => {
  const scope = req.query.scope || "all"; // chocolate|kacchi|duck|money|aplus|zero|fame
  const limit = Math.min(50, Math.max(5, parseInt(req.query.limit) || 10));

  let sortField;
  let extraFilter = {};
  switch (scope) {
    case "chocolate":
      sortField = { "summary.chocolate": -1 };
      break;
    case "kacchi":
      sortField = { "summary.kacchi": -1 };
      break;
    case "duck":
      sortField = { "summary.duck": -1 };
      break;
    case "money":
      sortField = { "summary.totalDue": -1 };
      break;
    case "aplus":
      sortField = { "summary.aPlusCount": -1 };
      break;
    case "zero":
      sortField = { name: 1 };
      extraFilter = {
        "summary.chocolate": 0, "summary.kacchi": 0, "summary.duck": 0,
        "summary.totalDue": 0, "summary.aPlusCount": 0,
      };
      break;
    case "fame":
      sortField = { "summary.aPlusCount": -1, "summary.totalPaid": 1 };
      break;
    default:
      sortField = { "summary.totalDue": -1 };
  }

  const students = await Student.find(extraFilter)
    .select("name studentId department semester batch photo summary")
    .sort(sortField)
    .limit(limit)
    .lean();

  return sendSuccess(res, { items: students, scope }, "Leaderboard fetched.");
});

export const analytics = wrapAsync(async (req, res) => {
  const today = new Date();
  const last12 = new Date(today.getFullYear(), today.getMonth() - 11, 1);

  const [
    monthlyCollection,
    monthlyPending,
    penaltyTypeDist,
    departmentComparison,
    semesterComparison,
    topPenalized,
    topAPlus,
    revenueChart,
  ] = await Promise.all([
    Payment.aggregate([
      { $match: { paymentDate: { $gte: last12 } } },
      { $group: { _id: { y: { $year: "$paymentDate" }, m: { $month: "$paymentDate" } }, total: { $sum: "$amount" } } },
      { $sort: { "_id.y": 1, "_id.m": 1 } },
    ]),
    Student.aggregate([
      { $group: { _id: null, total: { $sum: "$summary.totalDue" } } },
    ]),
    Penalty.aggregate([
      { $group: { _id: "$type", count: { $sum: 1 }, total: { $sum: "$amount" } } },
      { $sort: { total: -1 } },
    ]),
    Penalty.aggregate([
      { $group: { _id: "$department", total: { $sum: "$amount" }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    Penalty.aggregate([
      { $group: { _id: "$semester", total: { $sum: "$amount" }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Student.aggregate([
      { $match: { "summary.totalDue": { $gt: 0 } } },
      { $sort: { "summary.totalDue": -1 } },
      { $limit: 10 },
      { $project: { name: 1, studentId: 1, department: 1, total: "$summary.totalDue" } },
    ]),
    Student.aggregate([
      { $match: { "summary.aPlusCount": { $gt: 0 } } },
      { $sort: { "summary.aPlusCount": -1 } },
      { $limit: 10 },
      { $project: { name: 1, studentId: 1, department: 1, count: "$summary.aPlusCount" } },
    ]),
    Payment.aggregate([
      { $match: { paymentDate: { $gte: last12 } } },
      {
        $group: {
          _id: { y: { $year: "$paymentDate" }, m: { $month: "$paymentDate" } },
          revenue: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.y": 1, "_id.m": 1 } },
    ]),
  ]);

  return sendSuccess(res, {
    monthlyCollection: monthlyCollection.map((m) => ({ label: `${m._id.y}-${String(m._id.m).padStart(2, "0")}`, total: m.total })),
    monthlyPending: monthlyPending[0]?.total || 0,
    penaltyTypeDistribution: penaltyTypeDist.map((p) => ({ label: p._id, count: p.count, total: p.total })),
    departmentComparison: departmentComparison.map((d) => ({ label: d._id, total: d.total, count: d.count })),
    semesterComparison: semesterComparison.map((s) => ({ label: `Sem ${s._id}`, total: s.total, count: s.count })),
    topPenalizedStudents: topPenalized,
    topAPlusStudents: topAPlus,
    revenueChart: revenueChart.map((r) => ({ label: `${r._id.y}-${String(r._id.m).padStart(2, "0")}`, revenue: r.revenue, count: r.count })),
  }, "Analytics fetched.");
});

export default { leaderboard, analytics };
