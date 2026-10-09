import jwt from "jsonwebtoken";
import crypto from "crypto";
import config from "../config/index.js";

export function signToken(payload) {
  return jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
}

export function signResetToken() {
  const token = crypto.randomBytes(32).toString("hex");
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  const expires = new Date(Date.now() + 30 * 60 * 1000); // 30 min
  return { token, hash, expires };
}

export function generateReceiptNo(prefix = "RCP") {
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const rand = Math.floor(Math.random() * 1e6)
    .toString()
    .padStart(6, "0");
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export default { signToken, signResetToken, generateReceiptNo };
