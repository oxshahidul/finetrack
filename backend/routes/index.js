import { Router } from "express";
import rateLimit from "express-rate-limit";

import * as authCtrl from "../controllers/authController.js";
import * as studentCtrl from "../controllers/studentController.js";
import * as penaltyCtrl from "../controllers/penaltyController.js";
import * as paymentCtrl from "../controllers/paymentController.js";
import * as dashboardCtrl from "../controllers/dashboardController.js";
import * as noticeCtrl from "../controllers/noticeController.js";
import * as analyticsCtrl from "../controllers/analyticsController.js";
import * as reportCtrl from "../controllers/reportController.js";
import * as auditCtrl from "../controllers/auditController.js";
import * as settingsCtrl from "../controllers/settingsController.js";
import * as myCtrl from "../controllers/myStudentController.js";
import * as attendanceCtrl from "../controllers/attendanceController.js";
import * as teacherCtrl from "../controllers/teacherController.js";
import * as masterCtrl from "../controllers/masterController.js";
import * as bannerCtrl from "../controllers/bannerController.js";

import { protect, requireTeacher, requireStudent, requireAdmin } from "../middlewares/auth.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many auth attempts. Please try again later." },
});

// =================== Public ===================
router.get("/health", (_req, res) => res.json({ success: true, message: "FineTrack API is healthy." }));
router.get("/auth/public-settings", authCtrl.getPublicSettings);
router.get("/banners", bannerCtrl.listBanners); // login page slideshow

// =================== Auth ===================
router.post("/auth/login", authLimiter, authCtrl.login);
router.post("/auth/logout", authCtrl.logout);
router.post("/auth/forgot-password", authLimiter, authCtrl.forgotPassword);
router.post("/auth/reset-password", authLimiter, authCtrl.resetPassword);

// =================== Authenticated (any role) ===================
router.use(protect);
router.get("/auth/me", authCtrl.me);
router.put("/auth/profile", authCtrl.updateProfile);
router.put("/auth/admin-credentials", authCtrl.updateAdminCredentials);
router.put("/auth/change-password", authCtrl.changePassword);

// =================== Student-scoped ===================
router.get("/student/dashboard", requireStudent, dashboardCtrl.studentDashboard);
router.get("/student/penalties", requireStudent, myCtrl.myPenalties);
router.get("/student/payments", requireStudent, myCtrl.myPayments);
router.get("/student/notices", requireStudent, myCtrl.myNotices);
router.get("/student/payments/:id/receipt", requireStudent, myCtrl.myReceipt);

// =================== Teacher / Admin ===================
router.use("/teacher", requireTeacher);

router.get("/teacher/dashboard", dashboardCtrl.teacherDashboard);

// Students
router.get("/teacher/students", studentCtrl.listStudents);
router.get("/teacher/students/stats", studentCtrl.getStudentStats);
router.get("/teacher/students/export", studentCtrl.exportStudents);
router.get("/teacher/students/template", studentCtrl.downloadTemplate);
router.post("/teacher/students/import", studentCtrl.importStudents);
router.post("/teacher/students/bulk-delete", studentCtrl.bulkDeleteStudents);
router.get("/teacher/students/:id", studentCtrl.getStudent);
router.post("/teacher/students", studentCtrl.createStudent);
router.put("/teacher/students/:id", studentCtrl.updateStudent);
router.delete("/teacher/students/:id", studentCtrl.deleteStudent);

// Penalties
router.get("/teacher/penalties", penaltyCtrl.listPenalties);
router.post("/teacher/penalties", penaltyCtrl.createPenalty);
router.post("/teacher/penalties/bulk", penaltyCtrl.bulkCreatePenalties);
router.get("/teacher/penalties/custom", penaltyCtrl.listCustomPenalties);
router.post("/teacher/penalties/custom", penaltyCtrl.createCustomPenalty);
router.delete("/teacher/penalties/custom/:id", penaltyCtrl.deleteCustomPenalty);
router.get("/teacher/penalties/:id", penaltyCtrl.getPenalty);
router.put("/teacher/penalties/:id", penaltyCtrl.updatePenalty);
router.delete("/teacher/penalties/:id", penaltyCtrl.deletePenalty);

// Payments
router.get("/teacher/payments", paymentCtrl.listPayments);
router.post("/teacher/payments", paymentCtrl.createPayment);
router.post("/teacher/payments/bulk", paymentCtrl.bulkCreatePayments);
router.delete("/teacher/payments/:id", paymentCtrl.deletePayment);
router.get("/teacher/payments/:id/receipt", paymentCtrl.downloadReceipt);

// Teacher / admin accounts (admin only — system access management)
router.get("/teacher/teachers", requireAdmin, teacherCtrl.listTeachers);
router.post("/teacher/teachers", requireAdmin, teacherCtrl.createTeacher);
router.put("/teacher/teachers/:id", requireAdmin, teacherCtrl.updateTeacher);
router.delete("/teacher/teachers/:id", requireAdmin, teacherCtrl.deleteTeacher);

// Master data: dropdown options (teachers read, admin manages)
router.get("/teacher/masters", masterCtrl.listMasters);
router.post("/teacher/masters", requireAdmin, masterCtrl.createMaster);
router.put("/teacher/masters/:id", requireAdmin, masterCtrl.updateMaster);
router.delete("/teacher/masters/:id", requireAdmin, masterCtrl.deleteMaster);

// Login-page slideshow (admin manages)
router.get("/teacher/banners", requireAdmin, bannerCtrl.listBanners);
router.post("/teacher/banners", requireAdmin, bannerCtrl.createBanner);
router.put("/teacher/banners/:id", requireAdmin, bannerCtrl.updateBanner);
router.delete("/teacher/banners/:id", requireAdmin, bannerCtrl.deleteBanner);

// Attendance sheets (draft -> confirm generates penalties)
router.get("/teacher/attendance", attendanceCtrl.listSheets);
router.post("/teacher/attendance", attendanceCtrl.createSheet);
router.get("/teacher/attendance/:id", attendanceCtrl.getSheet);
router.put("/teacher/attendance/:id", attendanceCtrl.updateSheet);
router.post("/teacher/attendance/:id/confirm", attendanceCtrl.confirmSheet);
router.delete("/teacher/attendance/:id", attendanceCtrl.deleteSheet);

// Notices
router.get("/teacher/notices", noticeCtrl.listNotices);
router.post("/teacher/notices", noticeCtrl.createNotice);
router.delete("/teacher/notices/all", noticeCtrl.deleteAllNotices);
router.delete("/teacher/notices/:id", noticeCtrl.deleteNotice);
router.put("/teacher/notices/:id/read", noticeCtrl.markNoticeRead);

// Analytics & Leaderboard
router.get("/teacher/analytics", analyticsCtrl.analytics);
router.get("/teacher/leaderboard", analyticsCtrl.leaderboard);

// Reports
router.get("/teacher/reports", reportCtrl.generateReport);
router.get("/teacher/reports/export", reportCtrl.exportReport);

// Audit logs
router.get("/teacher/audit", auditCtrl.listAuditLogs);
router.get("/teacher/audit/stats", auditCtrl.auditStats);

// Settings
router.get("/teacher/settings", settingsCtrl.getSettings);
router.put("/teacher/settings", settingsCtrl.updateSettings);

// =================== Student also can download own receipts / view notices ===================
router.get("/notices", noticeCtrl.listNotices);
router.put("/notices/:id/read", noticeCtrl.markNoticeRead);

export default router;
