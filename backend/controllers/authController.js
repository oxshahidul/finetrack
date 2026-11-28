import Teacher from "../models/Teacher.js";
import Student from "../models/Student.js";
import Settings from "../models/Settings.js";
import ApiError from "../utils/ApiError.js";
import { sendSuccess, getClientIp } from "../utils/response.js";
import { signToken, signResetToken } from "../utils/jwt.js";
import { wrapAsync } from "../middlewares/error.js";
import logActivity from "../middlewares/audit.js";
import config from "../config/index.js";

const TOKEN_COOKIE = "token";

function setTokenCookie(res, token, remember = false) {
  const maxAge = remember ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  res.cookie(TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: config.env === "production",
    sameSite: config.env === "production" ? "none" : "lax",
    maxAge,
  });
}

export const login = wrapAsync(async (req, res) => {
  const { email, password, role, remember } = req.body;
  if (!email || !password || !role) {
    throw ApiError.badRequest("Email/ID, password and role are required.");
  }

  let user;
  if (role === "teacher" || role === "admin") {
    user = await Teacher.findOne({ email: email.toLowerCase() }).select("+password");
  } else if (role === "student") {
    // Students may log in with either their email or their student ID
    const identifier = String(email).trim();
    user = await Student.findOne({
      $or: [{ email: identifier.toLowerCase() }, { studentId: identifier.toUpperCase() }],
    }).select("+password");
  } else {
    throw ApiError.badRequest("Invalid role.");
  }

  if (!user) throw ApiError.unauthorized("Invalid credentials.");
  const ok = await user.comparePassword(password);
  if (!ok) throw ApiError.unauthorized("Invalid credentials.");

  if (role === "teacher" && user.isActive === false) {
    throw ApiError.forbidden("Account is disabled. Contact administrator.");
  }

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken({ id: user._id, role: user.role || role });
  if (remember) setTokenCookie(res, token, true);

  const safe = user.toJSON();
  logActivity({
    actor: user._id,
    actorModel: role === "student" ? "Student" : "Teacher",
    actorName: user.name,
    action: "login",
    entity: "auth",
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(
    res,
    { token, user: safe },
    "Login successful."
  );
});

export const logout = wrapAsync(async (req, res) => {
  res.clearCookie(TOKEN_COOKIE);
  if (req.user) {
    logActivity({
      actor: req.user._id,
      actorModel: req.user.role === "student" ? "Student" : "Teacher",
      actorName: req.user.name,
      action: "logout",
      entity: "auth",
      ipAddress: getClientIp(req),
      userAgent: req.headers["user-agent"] || "",
    });
  }
  return sendSuccess(res, {}, "Logged out.");
});

export const me = wrapAsync(async (req, res) => {
  return sendSuccess(res, { user: req.user }, "Current user.");
});

export const forgotPassword = wrapAsync(async (req, res) => {
  const { email, role } = req.body;
  if (!email || !role) throw ApiError.badRequest("Email and role are required.");

  let user;
  if (role === "teacher") user = await Teacher.findOne({ email: email.toLowerCase() });
  else user = await Student.findOne({ email: email.toLowerCase() });

  // Always return success to avoid user enumeration
  if (!user) return sendSuccess(res, {}, "If the account exists, a reset link has been sent.");

  const { token, hash, expires } = signResetToken();
  user.passwordResetToken = hash;
  user.passwordResetExpires = expires;
  await user.save({ validateBeforeSave: false });

  // In production, email this token. For demo we return it.
  logActivity({
    actor: user._id,
    actorModel: role === "student" ? "Student" : "Teacher",
    actorName: user.name,
    action: "password_reset_requested",
    entity: "auth",
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, { resetToken: token }, "Password reset token generated.");
});

export const resetPassword = wrapAsync(async (req, res) => {
  const { token, role, password } = req.body;
  if (!token || !role || !password) throw ApiError.badRequest("Token, role and new password are required.");
  if (password.length < 6) throw ApiError.badRequest("Password must be at least 6 characters.");

  const crypto = (await import("crypto")).default;
  const hash = crypto.createHash("sha256").update(token).digest("hex");

  let user;
  if (role === "teacher") user = await Teacher.findOne({ passwordResetToken: hash });
  else user = await Student.findOne({ passwordResetToken: hash });

  if (!user) throw ApiError.badRequest("Invalid or expired token.");
  if (user.passwordResetExpires && user.passwordResetExpires < new Date()) {
    throw ApiError.badRequest("Token expired. Please request a new reset link.");
  }

  user.password = password;
  user.passwordResetToken = null;
  user.passwordResetExpires = null;
  await user.save();

  logActivity({
    actor: user._id,
    actorModel: role === "student" ? "Student" : "Teacher",
    actorName: user.name,
    action: "password_reset",
    entity: "auth",
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, {}, "Password reset successful. Please login.");
});

export const changePassword = wrapAsync(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) throw ApiError.badRequest("Current and new passwords are required.");
  if (newPassword.length < 6) throw ApiError.badRequest("New password must be at least 6 characters.");

  let user;
  if (req.user.role === "student") user = await Student.findById(req.user._id).select("+password");
  else user = await Teacher.findById(req.user._id).select("+password");

  const ok = await user.comparePassword(currentPassword);
  if (!ok) throw ApiError.unauthorized("Current password is incorrect.");

  user.password = newPassword;
  await user.save();

  logActivity({
    actor: user._id,
    actorModel: req.user.role === "student" ? "Student" : "Teacher",
    actorName: user.name,
    action: "password_changed",
    entity: "auth",
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, {}, "Password changed successfully.");
});

export const updateProfile = wrapAsync(async (req, res) => {
  const { name, phone, photo, department, designation, semester, batch } = req.body;
  let user;
  if (req.user.role === "student") {
    user = await Student.findById(req.user._id);
    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (photo) user.photo = photo;
    if (department) user.department = department;
    if (semester) user.semester = semester;
    if (batch) user.batch = batch;
  } else {
    user = await Teacher.findById(req.user._id);
    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (photo) user.photo = photo;
    if (department) user.department = department;
    if (designation) user.designation = designation;
  }
  await user.save();

  logActivity({
    actor: user._id,
    actorModel: req.user.role === "student" ? "Student" : "Teacher",
    actorName: user.name,
    action: "profile_updated",
    entity: "profile",
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, { user: user.toJSON() }, "Profile updated.");
});

export const updateAdminCredentials = wrapAsync(async (req, res) => {
  if (req.user.role !== "admin") throw ApiError.forbidden("Only the super admin can change these credentials.");
  const { currentPassword, email, password } = req.body;
  if (!currentPassword) throw ApiError.badRequest("Current password is required.");

  const user = await Teacher.findById(req.user._id).select("+password");
  if (!user || user.role !== "admin") throw ApiError.notFound("Admin account not found.");
  if (!(await user.comparePassword(currentPassword))) throw ApiError.unauthorized("Current password is incorrect.");

  const newEmail = email?.trim().toLowerCase();
  if (newEmail && newEmail !== user.email) {
    const clash = await Teacher.findOne({ email: newEmail });
    if (clash) throw ApiError.conflict("Another account already uses this email.");
    user.email = newEmail;
  }
  if (password) {
    if (String(password).length < 6) throw ApiError.badRequest("New password must be at least 6 characters.");
    user.password = password; // pre-save hook hashes it
  }
  await user.save();

  logActivity({
    actor: user._id,
    actorModel: "Teacher",
    actorName: user.name,
    action: "admin_credentials_updated",
    entity: "admin_credentials",
    details: { emailChanged: Boolean(newEmail && newEmail !== user.email), passwordChanged: Boolean(password) },
    ipAddress: getClientIp(req),
    userAgent: req.headers["user-agent"] || "",
  });

  return sendSuccess(res, { user: user.toJSON() }, "Super admin credentials updated. Please sign in again.");
});

export const getPublicSettings = wrapAsync(async (req, res) => {
  const s = (await Settings.findOne()) || {};
  return sendSuccess(res, {
    institutionName: s.institutionName || "FineTrack Academy",
    logo: s.logo || "",
    currency: s.currency || "BDT",
    currencySymbol: s.currencySymbol || "৳",
    theme: s.theme || "light",
  }, "Public settings.");
});

export default { login, logout, me, forgotPassword, resetPassword, changePassword, updateProfile, getPublicSettings };
