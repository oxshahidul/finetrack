import api from "./api.js";

export const authService = {
  login: (payload) => api.post("/auth/login", payload).then((r) => r.data.data),
  logout: () => api.post("/auth/logout").then((r) => r.data),
  me: () => api.get("/auth/me").then((r) => r.data.data),
  forgotPassword: (payload) => api.post("/auth/forgot-password", payload).then((r) => r.data),
  resetPassword: (payload) => api.post("/auth/reset-password", payload).then((r) => r.data),
  changePassword: (payload) => api.put("/auth/change-password", payload).then((r) => r.data),
  updateProfile: (payload) => api.put("/auth/profile", payload).then((r) => r.data.data),
  updateAdminCredentials: (payload) => api.put("/auth/admin-credentials", payload).then((r) => r.data.data),
  publicSettings: () => api.get("/auth/public-settings").then((r) => r.data.data),
};

export const studentService = {
  list: (params) => api.get("/teacher/students", { params }).then((r) => r.data.data),
  get: (id) => api.get(`/teacher/students/${id}`).then((r) => r.data.data.student),
  create: (payload) => api.post("/teacher/students", payload).then((r) => r.data.data.student),
  update: (id, payload) => api.put(`/teacher/students/${id}`, payload).then((r) => r.data.data.student),
  remove: (id) => api.delete(`/teacher/students/${id}`).then((r) => r.data),
  bulkDelete: (ids) => api.post("/teacher/students/bulk-delete", { ids }).then((r) => r.data.data),
  stats: () => api.get("/teacher/students/stats").then((r) => r.data.data),
  exportUrl: (params) => `/teacher/students/export?${new URLSearchParams(params).toString()}`,
  templateUrl: () => "/teacher/students/template",
  importFile: (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return api
      .post("/teacher/students/import", fd, { headers: { "Content-Type": "multipart/form-data" } })
      .then((r) => r.data.data);
  },
};

export const penaltyService = {
  list: (params) => api.get("/teacher/penalties", { params }).then((r) => r.data.data),
  get: (id) => api.get(`/teacher/penalties/${id}`).then((r) => r.data.data.penalty),
  create: (payload) => api.post("/teacher/penalties", payload).then((r) => r.data.data.penalty),
  bulk: (payload) => api.post("/teacher/penalties/bulk", payload).then((r) => r.data.data),
  update: (id, payload) => api.put(`/teacher/penalties/${id}`, payload).then((r) => r.data.data.penalty),
  remove: (id) => api.delete(`/teacher/penalties/${id}`).then((r) => r.data),
  listCustom: () => api.get("/teacher/penalties/custom").then((r) => r.data.data.items),
  createCustom: (payload) => api.post("/teacher/penalties/custom", payload).then((r) => r.data.data.customPenalty),
  removeCustom: (id) => api.delete(`/teacher/penalties/custom/${id}`).then((r) => r.data),
};

export const paymentService = {
  list: (params) => api.get("/teacher/payments", { params }).then((r) => r.data.data),
  create: (payload) => api.post("/teacher/payments", payload).then((r) => r.data.data.payment),
  bulk: (payload) => api.post("/teacher/payments/bulk", payload).then((r) => r.data.data),
  remove: (id) => api.delete(`/teacher/payments/${id}`).then((r) => r.data),
  receiptUrl: (id) => `/teacher/payments/${id}/receipt`,
};

export const dashboardService = {
  teacher: () => api.get("/teacher/dashboard").then((r) => r.data.data),
  student: () => api.get("/student/dashboard").then((r) => r.data.data),
};

export const myService = {
  penalties: (params) => api.get("/student/penalties", { params }).then((r) => r.data.data),
  payments: (params) => api.get("/student/payments", { params }).then((r) => r.data.data),
  notices: (params) => api.get("/student/notices", { params }).then((r) => r.data.data),
  receiptUrl: (id) => `/student/payments/${id}/receipt`,
};

export const noticeService = {
  list: (params) => api.get("/notices", { params }).then((r) => r.data.data),
  create: (payload) => api.post("/teacher/notices", payload).then((r) => r.data.data.notice),
  remove: (id) => api.delete(`/teacher/notices/${id}`).then((r) => r.data),
  removeAll: () => api.delete("/teacher/notices/all").then((r) => r.data),
  markRead: (id) => api.put(`/notices/${id}/read`).then((r) => r.data),
};

export const analyticsService = {
  analytics: () => api.get("/teacher/analytics").then((r) => r.data.data),
  leaderboard: (scope, limit = 10) =>
    api.get("/teacher/leaderboard", { params: { scope, limit } }).then((r) => r.data.data),
};

export const reportService = {
  generate: (params) => api.get("/teacher/reports", { params }).then((r) => r.data.data),
  exportUrl: (params) => `/teacher/reports/export?${new URLSearchParams(params).toString()}`,
};

export const auditService = {
  list: (params) => api.get("/teacher/audit", { params }).then((r) => r.data.data),
  stats: () => api.get("/teacher/audit/stats").then((r) => r.data.data),
};

export const settingsService = {
  get: () => api.get("/teacher/settings").then((r) => r.data.data.settings),
  update: (payload) => api.put("/teacher/settings", payload).then((r) => r.data.data.settings),
};

export const attendanceService = {
  list: (params) => api.get("/teacher/attendance", { params }).then((r) => r.data.data),
  get: (id) => api.get(`/teacher/attendance/${id}`).then((r) => r.data.data.sheet),
  create: (payload) => api.post("/teacher/attendance", payload).then((r) => r.data.data.sheet),
  update: (id, payload) => api.put(`/teacher/attendance/${id}`, payload).then((r) => r.data.data.sheet),
  confirm: (id) => api.post(`/teacher/attendance/${id}/confirm`).then((r) => r.data),
  remove: (id) => api.delete(`/teacher/attendance/${id}`).then((r) => r.data),
};

export const teacherService = {
  list: (params) => api.get("/teacher/teachers", { params }).then((r) => r.data.data),
  create: (payload) => api.post("/teacher/teachers", payload).then((r) => r.data.data.teacher),
  update: (id, payload) => api.put(`/teacher/teachers/${id}`, payload).then((r) => r.data.data.teacher),
  remove: (id) => api.delete(`/teacher/teachers/${id}`).then((r) => r.data),
};

export const masterService = {
  list: (params) => api.get("/teacher/masters", { params }).then((r) => r.data.data),
  create: (payload) => api.post("/teacher/masters", payload).then((r) => r.data.data.master),
  update: (id, payload) => api.put(`/teacher/masters/${id}`, payload).then((r) => r.data.data.master),
  remove: (id) => api.delete(`/teacher/masters/${id}`).then((r) => r.data),
};

export const bannerService = {
  // public — login page slideshow (active slides only)
  list: () => api.get("/banners").then((r) => r.data.data.banners),
  // admin — includes hidden slides
  adminList: () => api.get("/teacher/banners").then((r) => r.data.data.banners),
  create: (file, title = "") => {
    const fd = new FormData();
    fd.append("image", file);
    if (title) fd.append("title", title);
    return api
      .post("/teacher/banners", fd, { headers: { "Content-Type": "multipart/form-data" } })
      .then((r) => r.data.data.banner);
  },
  update: (id, payload) => api.put(`/teacher/banners/${id}`, payload).then((r) => r.data.data.banner),
  updateFile: (id, file) => {
    const fd = new FormData();
    fd.append("image", file);
    return api
      .put(`/teacher/banners/${id}`, fd, { headers: { "Content-Type": "multipart/form-data" } })
      .then((r) => r.data.data.banner);
  },
  move: (id, dir) => api.put(`/teacher/banners/${id}`, { move: dir }).then((r) => r.data.data.banner),
  remove: (id) => api.delete(`/teacher/banners/${id}`).then((r) => r.data),
};

export const apiRoot = api.defaults.baseURL;
