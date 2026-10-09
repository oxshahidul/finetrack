import jwt from "jsonwebtoken";
import config from "../config/index.js";
import Teacher from "../models/Teacher.js";
import Student from "../models/Student.js";

export async function protect(req, res, next) {
  try {
    let token;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({ success: false, message: "Not authorized, no token provided." });
    }

    const decoded = jwt.verify(token, config.jwt.secret);
    let user = null;
    let role = null;

    if (decoded.role === "teacher" || decoded.role === "admin") {
      user = await Teacher.findById(decoded.id);
      role = user?.role || "teacher";
    } else if (decoded.role === "student") {
      user = await Student.findById(decoded.id);
      role = "student";
    }

    if (!user || (user.isActive === false && role !== "student")) {
      return res.status(401).json({ success: false, message: "Token is invalid or account is disabled." });
    }

    req.user = user.toObject();
    req.user.role = role;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: "Token verification failed.", error: err.message });
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated." });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Access denied. Insufficient permissions." });
    }
    next();
  };
}

export const requireTeacher = authorize("teacher", "admin");
export const requireAdmin = authorize("admin");
export const requireStudent = authorize("student");

export default protect;
